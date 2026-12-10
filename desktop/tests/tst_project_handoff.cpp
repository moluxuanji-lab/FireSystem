#include "core/OfflineProject.h"
#include "core/ProjectHandoff.h"
#include "core/ScenarioBook.h"
#include "core/SettingsService.h"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject project(const QString &id, const QString &title = QStringLiteral("Workshop"))
{
    auto p = OfflineProject::defaults();
    p["projectId"] = id;
    p["name"] = title;
    return p;
}
QJsonObject exampleCase(int degrees = 85)
{
    return {{"id","case-1"},{"name","Temperature sample"},{"endMs",3},
            {"samples",QJsonArray{QJsonObject{{"timeMs",1},{"input","cabinet.temperature"},{"physical","AI1"},{"value",degrees}}}},
            {"expectations",QJsonArray{QJsonObject{{"kind","occurs"},{"subject","level1"},{"code","ALARM_LEVEL1"},
                                                    {"fromMs",1},{"toMs",1}}}}};
}
QJsonObject book(const QJsonObject &p, bool empty=false, int degrees=85)
{
    auto b=ScenarioBook::blank(p["projectId"].toString());
    if (!empty) b["cases"]=QJsonArray{exampleCase(degrees)};
    return b;
}
QByteArray encoded(const QJsonObject &o) { return QJsonDocument(o).toJson(QJsonDocument::Compact); }
QByteArray bytes(const QString &path)
{
    QFile f(path);if (!f.open(QIODevice::ReadOnly))return {};
    return f.readAll();
}
bool writeRaw(const QString &path,const QByteArray &data)
{
    QFile f(path);return f.open(QIODevice::WriteOnly|QIODevice::Truncate)&&f.write(data)==data.size();
}
bool signIn(SettingsService &service,const QTemporaryDir &dir)
{
    const auto req=dir.filePath("request.json"), lic=dir.filePath("license.json");
    return service.signIn("debug","lince").isEmpty() && service.exportLicenseRequestToFile(req)
        && service.importLicenseRequestForIssue(req) && service.exportIssuedLicenseToFile(lic,"years",1,"")
        && service.importLicenseFromFile(lic) && service.unlocked();
}
QString bookPath(const QTemporaryDir &d,const QString &id)
{
    return d.filePath("scenario-book-"+ScenarioBook::digest({{"projectId",id}})+".json");
}
QString publish(const QTemporaryDir &d,const QJsonObject &p,const QJsonObject &b,const QString &filename="sample.fshandoff")
{
    const auto path=d.filePath(filename);
    return ProjectHandoff::write(path,ProjectHandoff::encode(p,b)).isEmpty()?path:QString();
}
}

class TestProjectHandoff : public QObject
{
    Q_OBJECT
private slots:
    void formatIntegrityAndReferenceTypes()
    {
        const auto p=project("room-A"), pack=ProjectHandoff::encode(p,book(p));
        const auto raw=encoded(pack);
        const auto good=ProjectHandoff::decode(raw);
        QVERIFY(good.error.isEmpty());QCOMPARE(good.project,p);QCOMPARE(good.book["cases"].toArray(),book(p)["cases"].toArray());
        QCOMPARE(good.book["scope"].toObject(),ProjectHandoff::scope(p));
        QVERIFY(good.book["reports"].toObject().isEmpty());
        for (auto bad : {raw.left(50),QByteArray(ProjectHandoff::maxBytes+1,'a')})
            QVERIFY(!ProjectHandoff::decode(bad).error.isEmpty());
        auto edit=pack;edit["version"]=2;
        QVERIFY(ProjectHandoff::decode(encoded(edit)).error.contains("版本"));
        edit=pack;edit["license"]=QJsonObject{{"token","example-only"}};
        QVERIFY(!ProjectHandoff::decode(encoded(edit)).error.isEmpty());
        edit=pack;auto scenarios=edit["scenarios"].toObject();scenarios["projectId"]="room-B";edit["scenarios"]=scenarios;
        QVERIFY(ProjectHandoff::decode(encoded(edit)).error.contains("不匹配"));
        edit=pack;scenarios=edit["scenarios"].toObject();scenarios["cases"]=QJsonArray{exampleCase(89)};edit["scenarios"]=scenarios;
        QVERIFY(ProjectHandoff::decode(encoded(edit)).error.contains("摘要"));
        edit=ProjectHandoff::encode(project("room-A","Another snapshot"),book(p));
        auto graft=pack;graft["scenarios"]=edit["scenarios"];graft["integrity"]=edit["integrity"];
        QVERIFY(ProjectHandoff::decode(encoded(graft)).error.contains("不匹配"));

        auto invalid=book(p);auto c=exampleCase();c["samples"]=QJsonArray{QJsonObject{{"timeMs",1},{"input","cabinet.temperature"},
            {"physical","AI2"},{"value",85}}};invalid["cases"]=QJsonArray{c};
        // Fully recomputing digests does not make references valid.
        QVERIFY(ProjectHandoff::decode(encoded(ProjectHandoff::encode(p,invalid))).error.contains("映射"));
    }

    void inspectCancelChangeAndCommit()
    {
        QTemporaryDir d,s;QVERIFY(d.isValid()&&s.isValid());
        SettingsService svc(d.path(),1000);QVERIFY(signIn(svc,d));
        const auto old=project("receiver"), p=project("room-A");
        QVERIFY(svc.activateOfflineProject(old.toVariantMap())["ok"].toBool());
        QVERIFY(svc.saveScenarioBook(book(old).toVariantMap())["ok"].toBool());
        const auto original = bytes(bookPath(d,"receiver"));
        const auto source=publish(s,p,book(p));QVERIFY(!source.isEmpty());
        const auto url=QUrl::fromLocalFile(source);
        const auto projectBefore=svc.activeProjectDigest();

        auto check=svc.inspectProjectHandoff(url);
        QVERIFY(check["canImport"].toBool());QCOMPARE(check["scenarioCount"].toInt(),1);
        QCOMPARE(svc.activeProjectDigest(),projectBefore);
        QVERIFY(!QFileInfo::exists(bookPath(d,"room-A")));
        svc.cancelProjectHandoff();
        QVERIFY(!svc.importProjectHandoff(check["token"].toString())["ok"].toBool());
        QCOMPARE(bytes(bookPath(d,"receiver")),original);

        check=svc.inspectProjectHandoff(url);
        QVERIFY(check["canImport"].toBool());
        QVERIFY(!publish(s,p,book(p,false,90)).isEmpty()); // Another valid, structurally intact file.
        QVERIFY(!svc.importProjectHandoff(check["token"].toString())["ok"].toBool());
        QCOMPARE(svc.activeProjectDigest(),projectBefore);
        QVERIFY(!QFileInfo::exists(bookPath(d,"room-A")));

        check=svc.inspectProjectHandoff(url);
        QVERIFY(check["canImport"].toBool());
        QVERIFY(svc.importProjectHandoff(check["token"].toString())["ok"].toBool());
        QCOMPARE(svc.activeOfflineProject()["projectId"].toString(),"room-A");
        QCOMPARE(bytes(bookPath(d,"receiver")),original);
        const auto newBytes=bytes(bookPath(d,"room-A"));QVERIFY(!newBytes.isEmpty());

        check=svc.inspectProjectHandoff(url);
        QVERIFY(check["sameStored"].toBool());
        QVERIFY(svc.importProjectHandoff(check["token"].toString())["sameStored"].toBool());
        QCOMPARE(bytes(bookPath(d,"room-A")),newBytes);

        QVERIFY(!publish(s,p,book(p,true)).isEmpty()); // No cases cannot erase a nonempty receiver.
        check=svc.inspectProjectHandoff(url);
        QVERIFY(check["ok"].toBool());QVERIFY(!check["canImport"].toBool());
        QVERIFY(!svc.importProjectHandoff(check["token"].toString())["ok"].toBool());
        QCOMPARE(bytes(bookPath(d,"room-A")),newBytes);
    }

    void legacyAdoptionAndWriteFailure()
    {
        QTemporaryDir d,s;QVERIFY(d.isValid()&&s.isValid());
        SettingsService svc(d.path(),1000);QVERIFY(signIn(svc,d));
        const auto old=project("working"), p=project("handoff-locked");
        QVERIFY(svc.activateOfflineProject(old.toVariantMap())["ok"].toBool());
        const auto oldPath=bookPath(d,"working");
        QVERIFY(writeRaw(oldPath,encoded(book(old))));
        QCOMPARE(svc.loadScenarioBook()["binding"].toString(),"legacy");
        QVERIFY(!svc.projectHandoffStatus()["ok"].toBool());
        QVERIFY(!svc.saveScenarioBook(book(old).toVariantMap())["ok"].toBool());
        QVERIFY(svc.saveScenarioBook(book(old).toVariantMap(),true)["ok"].toBool());
        QVERIFY(svc.projectHandoffStatus()["ok"].toBool());
        const auto before=bytes(oldPath);
        const auto stable=svc.activeProjectDigest();

        const auto target=bookPath(d,"handoff-locked"), source=publish(s,p,book(p));QVERIFY(!source.isEmpty());
        QVERIFY(writeRaw(target,encoded(book(p,true))));
        const auto plain=bytes(target);
        const auto ready=svc.inspectProjectHandoff(QUrl::fromLocalFile(source));
        QVERIFY(ready["canImport"].toBool());QCOMPARE(bytes(target),plain);
        QVERIFY(QFile::setPermissions(target,QFileDevice::ReadOwner|QFileDevice::ReadGroup|QFileDevice::ReadOther));
        // Elevated executors can bypass native mode bits; tests must not pretend that path fails there.
        if (QFileInfo(target).isWritable()) QSKIP("Executor can write files despite no edit permission");
        const auto r=svc.importProjectHandoff(ready["token"].toString());
        QVERIFY(!r["ok"].toBool());QVERIFY(r["error"].toString().contains("保存"));
        QCOMPARE(bytes(target),plain);QCOMPARE(bytes(oldPath),before);QCOMPARE(svc.activeProjectDigest(),stable);

    }

    void defaultIdentityAndDrafts()
    {
        QTemporaryDir d,s;QVERIFY(d.isValid()&&s.isValid());
        SettingsService svc(d.path(),1000);QVERIFY(signIn(svc,d));
        const auto initial=svc.activeProjectDigest();
        const auto sameId=project("demo-a","A different default-ID project");
        const auto sameIdFile=publish(s,sameId,book(sameId),QStringLiteral("same-id.fshandoff"));
        QVERIFY(!sameIdFile.isEmpty());
        const auto clash=svc.inspectProjectHandoff(QUrl::fromLocalFile(sameIdFile));
        QVERIFY(clash["ok"].toBool()); QVERIFY(!clash["canImport"].toBool());
        QVERIFY(!svc.importProjectHandoff(clash["token"].toString())["ok"].toBool());
        QCOMPARE(svc.activeProjectDigest(),initial);
        QVERIFY(!QFileInfo::exists(bookPath(d,"demo-a")));

        const auto p=project("new-target");
        const auto source=publish(s,p,book(p));
        const auto external=QUrl::fromLocalFile(s.filePath("from-app.fshandoff"));
        svc.keepUiDraft("project",svc.draftEpoch(),{{"dirty",true},{"values",QVariantList{"Unapplied"}}});
        QVERIFY(!svc.exportProjectHandoff(external)["ok"].toBool());
        const auto draft=svc.uiDraft("project");
        const auto preview=svc.inspectProjectHandoff(QUrl::fromLocalFile(source));
        QVERIFY(!preview["canImport"].toBool());
        QCOMPARE(svc.uiDraft("project"),draft);
    }
};
QTEST_GUILESS_MAIN(TestProjectHandoff)
#include "tst_project_handoff.moc"
