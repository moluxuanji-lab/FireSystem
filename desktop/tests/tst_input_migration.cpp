#include "core/GraphPreview.h"
#include "core/InputMigration.h"
#include "core/OfflineProject.h"
#include "core/ProjectHandoff.h"
#include "core/ProjectImage.h"
#include "core/ScenarioBook.h"
#include "core/SettingsService.h"

#include <QDir>
#include <QFile>
#include <QJsonDocument>
#include <QLockFile>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject fixture()
{
    auto p = OfflineProject::defaults();
    p["projectId"] = "pump-house";
    p["name"] = "provenance";
    const auto d = QJsonDocument::fromJson(R"json({
      "workflow":{"format":"firesystem.scan-graph","version":1,"scanMs":100,
        "inputs":[{"id":"probe","physical":"AI3","kind":"analog","ttlMs":300},
                  {"id":"arm","physical":"DI2","kind":"digital","ttlMs":2500},
                  {"id":"reserved","physical":"AI9","kind":"analog","ttlMs":2000}],
        "outputs":[{"id":"probe","physical":"DO4","maxPulseMs":500}],
        "flags":[{"id":"probe","initial":false}],
        "nodes":[{"id":"probe","op":"ge","input":"probe","value":50},
                 {"id":"fresh","op":"valid","input":"probe"},
                 {"id":"enabled","op":"eq","input":"arm","value":1},
                 {"id":"both","op":"and","a":"probe","b":"fresh"},
                 {"id":"qualified","op":"and","a":"both","b":"enabled"},
                 {"id":"ready","op":"held","a":"qualified","ms":200}],
        "actions":[{"id":"probe","op":"log","when":"ready","code":"USER.probe","text":"Original probe","capture":"probe"},
                   {"id":"light","op":"pulse","when":"ready","output":"probe","ms":100}]},
      "rxMap":[{"source":"std","id":291,"offset":1,"codec":"u8","input":"probe"},
               {"source":"rs485","id":7,"offset":6,"codec":"bit2","input":"arm"}]
    })json").object();
    p["workflow"] = d["workflow"];
    p["rxMap"] = d["rxMap"];
    return p;
}
QJsonObject cases(const QJsonObject &p)
{
    auto b = ScenarioBook::blank(p["projectId"].toString());
    b["scope"] = ProjectHandoff::scope(p);
    const auto c = QJsonDocument::fromJson(R"json({
        "id":"case-1","name":"Trace of probe","endMs":400,
        "samples":[{"input":"probe","physical":"AI3","timeMs":0,"value":61},
                   {"input":"arm","physical":"DI2","timeMs":0,"value":1},
                   {"input":"probe","physical":"AI3","timeMs":400,"value":null}],
        "expectations":[{"kind":"occurs","subject":"probe","code":"USER.probe","fromMs":200,"toMs":200},
                        {"kind":"output","subject":"probe","on":false}]
    })json").object();
    b["cases"] = QJsonArray{c};
    b["reports"] = QJsonObject{{"case-1",ScenarioBook::evaluate(p,p["workflow"].toObject(),c)}};
    return b;
}
bool setup(SettingsService &s, const QTemporaryDir &dir)
{
    if (!s.signIn("debug","lince").isEmpty()) return false;
    if (s.unlocked()) return true;
    const auto req = dir.filePath("request.json"), lic = dir.filePath("license.json");
    return s.exportLicenseRequestToFile(req) && s.importLicenseRequestForIssue(req)
        && s.exportIssuedLicenseToFile(lic,"years",1,"") && s.importLicenseFromFile(lic) && s.unlocked();
}
QString legacyPath(const QTemporaryDir &d, const QJsonObject &p)
{ return d.filePath("scenario-book-"+ScenarioBook::digest({{"projectId",p["projectId"]}})+".json"); }
QByteArray raw(const QString &path)
{ QFile file(path); return file.open(QIODevice::ReadOnly) ? file.readAll() : QByteArray(); }
QJsonObject active(const SettingsService &s)
{ return QJsonObject::fromVariantMap(s.activeOfflineProject()); }
QJsonObject displayedBook(const SettingsService &s)
{ return QJsonObject::fromVariantMap(s.loadScenarioBook()["document"].toMap()); }
QPair<QJsonObject, QJsonArray> replay(const QJsonObject &p, const QJsonObject &book)
{
    QJsonArray frames;
    const auto c = book["cases"].toArray().first().toObject();
    for (auto row : c["samples"].toArray()) {
        auto item = row.toObject();
        item.remove("input");
        frames.append(item);
    }
    const auto r = GraphPreview::replay(p["workflow"].toObject(),frames,c["endMs"].toInt());
    return {r, r["journal"].toObject()["records"].toArray()};
}
}

class TestInputMigration : public QObject
{
    Q_OBJECT
private slots:
    void typedAndReplayEquivalence()
    {
        const auto old=fixture(), b=cases(old);
        QVERIFY2(OfflineProject::error(old).isEmpty(),qPrintable(OfflineProject::error(old)));
        const auto got=InputMigration::plan(old,b,"probe","calibrated","AI7");
        QVERIFY2(got.error.isEmpty(),qPrintable(got.error));
        QCOMPARE(got.impacts.size(),6); // ge, valid, capture, CAN, case samples, report.
        const auto g=got.project["workflow"].toObject(), g0=old["workflow"].toObject();
        QCOMPARE(g["flags"],g0["flags"]);
        QCOMPARE(g["outputs"],g0["outputs"]);
        QCOMPARE(g["scanMs"],g0["scanMs"]);
        QCOMPARE(g["nodes"].toArray().at(3),g0["nodes"].toArray().at(3));
        const auto log=g["actions"].toArray().first().toObject();
        QCOMPARE(log["text"],QJsonValue("Original probe"));
        QCOMPARE(log["code"],QJsonValue("USER.probe"));
        QCOMPARE(log["id"],QJsonValue("probe"));
        QCOMPARE(log["capture"],QJsonValue("calibrated"));
        auto map=got.project["rxMap"].toArray();
        auto can = map[0].toObject();
        QCOMPARE(can["input"].toString(),"calibrated");
        can["input"]="probe";
        map[0]=can;
        QCOMPARE(map,old["rxMap"].toArray());
        const auto afterCase=got.book["cases"].toArray().first().toObject();
        QCOMPARE(afterCase["expectations"],b["cases"].toArray().first().toObject()["expectations"]);
        QCOMPARE(got.book["reports"].toObject().size(),0);
        const auto [beforeResult,beforeTrace]=replay(old,b);
        const auto [afterResult,afterTrace]=replay(got.project,got.book);
        QVERIFY(beforeResult["ok"].toBool());QVERIFY(afterResult["ok"].toBool());
        QCOMPARE(afterResult["outputs"],beforeResult["outputs"]);
        QCOMPARE(afterTrace.size(),beforeTrace.size());
        bool sawCaptured=false;
        for(qsizetype i=0; i<afterTrace.size(); ++i){
            auto newRecord=afterTrace.at(i).toObject(), beforeRecord=beforeTrace.at(i).toObject();
            auto fields=newRecord["fields"].toObject();
            if(fields.value("input")=="calibrated"){
                QCOMPARE(fields["physical"],QJsonValue("AI7"));
                if(newRecord["event"]=="USER.probe"){
                    sawCaptured=true;QCOMPARE(fields["value"],QJsonValue(61));
                    QCOMPARE(newRecord["timeMs"],QJsonValue(200));
                }
                fields["input"]="probe";fields["physical"]="AI3";
            }
            newRecord["fields"]=fields;
            newRecord.remove("detail");beforeRecord.remove("detail");
            QCOMPARE(newRecord,beforeRecord);
        }
        QVERIFY(sawCaptured);
        QCOMPARE(ScenarioBook::evaluate(got.project,g,afterCase)["status"],QJsonValue("pass"));
        const auto digital=InputMigration::plan(got.project,got.book,"arm","arm","DI4");
        QVERIFY2(digital.error.isEmpty(),qPrintable(digital.error));
        QCOMPARE(digital.project["rxMap"],got.project["rxMap"]);
        QCOMPARE(ScenarioBook::evaluate(digital.project,digital.project["workflow"].toObject(),
                                        digital.book["cases"].toArray().first().toObject())["status"],QJsonValue("pass"));
        QVERIFY(compileSimulationProject(old)!=compileSimulationProject(got.project));
        const auto renameOnly=InputMigration::plan(old,b,"probe","probeRev","AI3");
        QVERIFY(renameOnly.error.isEmpty());
        QCOMPARE(compileSimulationProject(old),compileSimulationProject(renameOnly.project));
    }

    void constraintsAndAtomicFailure()
    {
        QTemporaryDir dir;
        SettingsService s(dir.path(),1000);
        const auto project=fixture(), b=cases(project);
        QVERIFY(setup(s,dir));
        QVERIFY(s.activateOfflineProject(project.toVariantMap())["ok"].toBool());
        QVERIFY(s.saveScenarioBook(b.toVariantMap(),false)["ok"].toBool());
        const auto source=raw(legacyPath(dir,project));
        auto preview = [&s] {return s.previewInputMigration("probe","calibrated","AI7");};
        for(const auto &pair : QList<QPair<QString,QString>>{{"","AI7"},{"reserved","AI7"},{"clean","AI9"},{"clean","DI5"},
            {"clean","AI33"},{"probe","AI3"},{"clean","DO4"},{"clean","AI03"},{"其他","AI7"}})
            QVERIFY(!s.previewInputMigration("probe",pair.first,pair.second)["ok"].toBool());
        const auto first=preview();
        QVERIFY2(first["ok"].toBool(),qPrintable(first["error"].toString()));
        QCOMPARE(active(s),project); QCOMPARE(raw(legacyPath(dir,project)),source);
        s.cancelInputMigration();
        QVERIFY(!s.commitInputMigration(first["token"].toString())["ok"].toBool());

        auto p=preview(); QVERIFY(p["ok"].toBool());
        s.keepUiDraft("project",s.draftEpoch(),{{"dirty",true}});
        QVERIFY(!s.commitInputMigration(p["token"].toString())["ok"].toBool());
        QCOMPARE(s.uiDraft("project")["dirty"].toBool(),true);
        s.keepUiDraft("project",s.draftEpoch(),{{"dirty",false}});
        p=preview(); QVERIFY(p["ok"].toBool());
        auto changed=b;changed["reports"]=QJsonObject{};
        QVERIFY(s.saveScenarioBook(changed.toVariantMap(),false)["ok"].toBool());
        QVERIFY(!s.commitInputMigration(p["token"].toString())["ok"].toBool());
        QVERIFY(s.saveScenarioBook(b.toVariantMap(),false)["ok"].toBool());

        p=preview(); QVERIFY(p["ok"].toBool());
        {QLockFile lock(legacyPath(dir,project)+".lock"); QVERIFY(lock.tryLock(0));
         QVERIFY(!s.commitInputMigration(p["token"].toString())["ok"].toBool());}
        QCOMPARE(raw(legacyPath(dir,project)),source);
        QVERIFY(s.inputMigrationHistory().isEmpty());

        // The record is in a separate directory: source and store locks still
        // work when QSaveFile cannot create the new temporary record.
        QVERIFY(QDir(dir.path()).mkdir("input-migrations"));
        const auto folder=dir.filePath("input-migrations");
        p=preview(); QVERIFY(p["ok"].toBool());
        const auto badTarget=QDir(folder).filePath("input-migration-"+p["token"].toString()+".fsmigration");
        QVERIFY(QDir().mkdir(badTarget));
        QVERIFY(!s.commitInputMigration(p["token"].toString())["ok"].toBool());
        QVERIFY(QDir().rmdir(badTarget));
#ifdef Q_OS_UNIX
        QVERIFY(QFile::setPermissions(folder,QFileDevice::ReadOwner|QFileDevice::ExeOwner));
        p=preview(); QVERIFY(p["ok"].toBool());
        const auto rejected=s.commitInputMigration(p["token"].toString());
        QVERIFY(QFile::setPermissions(folder,QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner));
        QVERIFY2(!rejected["ok"].toBool() && rejected["error"].toString().contains("不能保存"), "Requires an ordinary unprivileged test user.");
#endif
        QVERIFY(s.inputMigrationHistory().isEmpty());
        QCOMPARE(active(s),project);QCOMPARE(raw(legacyPath(dir,project)),source);
    }

    void sourceIdentityAndLegacyBook()
    {
        QTemporaryDir dir;
        SettingsService s(dir.path(),1000);
        const auto project=fixture();
        QVERIFY(setup(s,dir));
        QVERIFY(s.activateOfflineProject(project.toVariantMap())["ok"].toBool());
        auto b = cases(project);
        b.remove("scope");
        QVERIFY(ScenarioBook::save(legacyPath(dir,project),b,project["projectId"].toString()).isEmpty());
        auto check=s.previewInputMigration("probe","calibrated","AI7");
        QVERIFY(!check["ok"].toBool());
        QVERIFY(check["error"].toString().contains("明确绑定"));
        QVERIFY(s.saveScenarioBook(b.toVariantMap(),true)["ok"].toBool());
        check=s.previewInputMigration("probe","calibrated","AI7");
        QVERIFY(check["ok"].toBool());
        auto altered=project;
        altered["name"]="Change after preview";
        QVERIFY(s.applyProjectDomain("project",altered.toVariantMap())["ok"].toBool());
        QVERIFY(!s.commitInputMigration(check["token"].toString())["ok"].toBool());
        QCOMPARE(active(s),altered);
        QVERIFY(s.inputMigrationHistory().isEmpty());
    }

    void restartIsolationAndIndependentLegacy()
    {
        QTemporaryDir dir;
        const auto old=fixture(), b=cases(old);
        const auto original=dir.filePath("original.json");
        QString token;
        QByteArray originalProject, originalBook;
        {
            SettingsService author(dir.path(),1000);
            QVERIFY(setup(author,dir));
            QVERIFY(author.activateOfflineProject(old.toVariantMap())["ok"].toBool());
            QVERIFY(author.saveScenarioBook(b.toVariantMap(),false)["ok"].toBool());
            QVERIFY(author.exportOfflineProject(QUrl::fromLocalFile(original),old.toVariantMap())["ok"].toBool());
            originalProject=raw(original);originalBook=raw(legacyPath(dir,old));
            const auto r=author.previewInputMigration("probe","calibrated","AI7");
            QVERIFY2(r["ok"].toBool(),qPrintable(r["error"].toString()));
            token=r["token"].toString();
            const auto committed=author.commitInputMigration(token);
            QVERIFY2(committed["ok"].toBool(),qPrintable(committed["error"].toString()));
            QVERIFY(!author.commitInputMigration(token)["ok"].toBool());
            QCOMPARE(author.inputMigrationHistory().size(),1);
            const auto current=displayedBook(author);
            QCOMPARE(current["reports"].toObject().size(),0);
            auto form=active(author);
            form["name"]="Later edit same ID";
            QVERIFY(author.applyProjectDomain("project",form.toVariantMap())["ok"].toBool());
            auto reconfigured=displayedBook(author);
            auto sampleCase=reconfigured["cases"].toArray().first().toObject();
            sampleCase["name"]="Only later edit";
            reconfigured["cases"]=QJsonArray{sampleCase};
            QVERIFY(author.saveScenarioBook(reconfigured.toVariantMap(),true)["ok"].toBool());
            // Deliberately do not export or separately save either migrated project as .json.
        }
        {
            SettingsService reader(dir.path(),1000);
            QVERIFY(setup(reader,dir));
            QVERIFY(reader.importOfflineProject(QUrl::fromLocalFile(original))["ok"].toBool());
            QCOMPARE(active(reader),old);
            QCOMPARE(displayedBook(reader)["reports"].toObject().size(),1);
            QCOMPARE(raw(original),originalProject);QCOMPARE(raw(legacyPath(dir,old)),originalBook);
            QVERIFY(reader.reopenInputMigration(token,false)["ok"].toBool());
            QCOMPARE(displayedBook(reader)["cases"].toArray().first().toObject()["name"],QJsonValue("Trace of probe"));
            QCOMPARE(displayedBook(reader)["reports"].toObject().size(),0);
            QCOMPARE(reader.activeInputMigrationVersion(),token+"-after");
            QCOMPARE(reader.projectHandoffStatus()["scenarioCount"].toInt(),1);
            QVERIFY(reader.reopenInputMigration(token,true)["ok"].toBool());
            QCOMPARE(active(reader),old);
            QCOMPARE(displayedBook(reader)["reports"].toObject().size(),1);
            QCOMPARE(reader.activeInputMigrationVersion(),token+"-before");
            QVERIFY(!reader.reopenInputMigration("../original.json",false)["ok"].toBool());
        }
    }
};
QTEST_GUILESS_MAIN(TestInputMigration)
#include "tst_input_migration.moc"
