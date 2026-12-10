#include "core/OfflineProject.h"
#include "core/ProjectHandoff.h"
#include "core/ProjectImage.h"
#include "core/ScenarioBook.h"
#include "core/SettingsService.h"

#include <QDir>
#include <QElapsedTimer>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QProcess>
#include <QTemporaryDir>
#include <QThread>
#include <QtTest>
#ifndef Q_OS_WIN
#include <unistd.h>
#endif

using namespace FireSystem;

namespace {
QByteArray bytes(const QString &path)
{
    QFile f(path);
    return f.open(QIODevice::ReadOnly) ? f.readAll() : QByteArray{};
}
bool put(const QString &path, const QByteArray &value)
{
    QFile f(path);
    return f.open(QIODevice::WriteOnly) && f.write(value) == value.size();
}
QJsonObject project(const QString &id)
{
    auto p = OfflineProject::defaults();
    p["projectId"] = id;
    p["name"] = "Ventilation checklist";
    return p;
}
QJsonObject sourceBook(const QString &id, bool withCases = true)
{
    auto b = ScenarioBook::blank(id);
    if (!withCases) return b;
    b["cases"] = QJsonArray{QJsonObject{{"id", "case-1"}, {"name", "确认输入和报警"}, {"endMs", 4},
        {"samples", QJsonArray{QJsonObject{{"timeMs", 1}, {"input", "cabinet.temperature"},
            {"physical", "AI1"}, {"value", 85}}}},
        {"expectations", QJsonArray{QJsonObject{{"kind", "occurs"}, {"subject", "level1"},
            {"code", "ALARM_LEVEL1"}, {"fromMs", 1}, {"toMs", 1}}}}}};
    return b;
}
QUrl url(const QTemporaryDir &d, const QString &name) { return QUrl::fromLocalFile(d.filePath(name)); }
QString canonical(const QUrl &url)
{
    QString error;
    return ProjectHandoff::newDestination(url.toLocalFile(), &error);
}
bool signIn(SettingsService &service, const QTemporaryDir &dir)
{
    const auto req = dir.filePath("request.json"), lic = dir.filePath("license.json");
    return service.signIn("debug", "lince").isEmpty() && service.exportLicenseRequestToFile(req)
        && service.importLicenseRequestForIssue(req) && service.exportIssuedLicenseToFile(lic, "years", 1, "")
        && service.importLicenseFromFile(lic) && service.unlocked();
}
QString record(const QTemporaryDir &data, const QString &id)
{
    return data.filePath("scenario-book-" + ScenarioBook::digest({{"projectId",id}}) + ".json");
}
int writer(const QStringList &args)
{
    const auto source = ProjectHandoff::read(args[2]);
    QString error;
    const auto copy = ProjectHandoff::copyDocument(source, args[4], "Concurrent example", &error);
    if (!error.isEmpty()) return 20;
    const auto outcome = ProjectHandoff::writeNew(args[3], copy, [&]() -> QString {
        if (!put(args[5], "staged")) return QStringLiteral("stage fixture failed");
        QElapsedTimer clock;
        clock.start();
        while (!QFile::exists(args[6]) && clock.elapsed() < 8000) QThread::msleep(20);
        return QFile::exists(args[6]) ? QString() : QStringLiteral("publish rendezvous timed out");
    });
    return outcome.isEmpty() ? 0 : outcome.contains("目标已存在") ? 17 : 21;
}
}

class TestProjectCopy : public QObject
{
    Q_OBJECT
private slots:
    void onlyNewIdentityAndDefinitions()
    {
        QTemporaryDir files;
        QVERIFY(files.isValid());
        for (const bool hasCases : {false, true}) {
            const auto path = files.filePath(hasCases ? "cases.fshandoff" : "empty.fshandoff");
            const auto base = project("source-2");
            QVERIFY(ProjectHandoff::write(path, ProjectHandoff::encode(base, sourceBook("source-2", hasCases))).isEmpty());
            const auto initial = bytes(path);
            QVERIFY(!initial.isEmpty());
            const auto input = ProjectHandoff::read(path);
            QString error;
            const auto cloned = ProjectHandoff::copyDocument(input, "new-2", "  通风试验  ", &error);
            QVERIFY2(error.isEmpty(), qPrintable(error));
            const auto copy = ProjectHandoff::decode(QJsonDocument(cloned).toJson(QJsonDocument::Compact));
            QVERIFY2(copy.error.isEmpty(), qPrintable(copy.error));
            QCOMPARE(copy.project["projectId"].toString(), "new-2");
            QCOMPARE(copy.project["name"].toString(), "通风试验");
            QCOMPARE(copy.book["projectId"].toString(), "new-2");
            QCOMPARE(copy.book["cases"], input.book["cases"]);
            QCOMPARE(copy.book["reports"].toObject().size(), 0);
            QCOMPARE(copy.book["scope"].toObject(), ProjectHandoff::scope(copy.project));
            auto check = copy.project;
            check["projectId"] = base["projectId"]; check["name"] = base["name"];
            QCOMPARE(check, base);
            QVERIFY(!compileSimulationProject(base).isEmpty());
            QCOMPARE(compileSimulationProject(copy.project), compileSimulationProject(base));
            QCOMPARE(bytes(path), initial);
            for (const QString &id : {QString(), QString("source-2"), QString("../invalid")}) {
                QVERIFY(ProjectHandoff::copyDocument(input, id, "New", &error).isEmpty());
                QVERIFY(!error.isEmpty());
            }
            QVERIFY(ProjectHandoff::copyDocument(input, "new-2", " \nX", &error).isEmpty());
            QVERIFY(!error.isEmpty());
        }
    }
    void workbenchStateIsIsolated()
    {
        QTemporaryDir files, data, receiver;
        QVERIFY(files.isValid() && data.isValid() && receiver.isValid());
        SettingsService svc(data.path(), 1000);
        QVERIFY(signIn(svc, data));
        const auto active = project("working");
        QVERIFY(svc.activateOfflineProject(active.toVariantMap())["ok"].toBool());
        QVERIFY(svc.saveScenarioBook(sourceBook("working").toVariantMap())["ok"].toBool());
        const auto kept = bytes(record(data, "working"));
        const auto original = url(files,"source.fshandoff");
        const auto target = url(files,"copy.fshandoff");
        const auto base = project("source");
        QVERIFY(ProjectHandoff::write(original.toLocalFile(), ProjectHandoff::encode(base, sourceBook("source"))).isEmpty());
        const auto sourceBytes = bytes(original.toLocalFile());
        const auto importToken = svc.inspectProjectHandoff(original)["token"].toString();
        QVERIFY(!importToken.isEmpty());
        svc.keepUiDraft("project", svc.draftEpoch(), {{"dirty", true}, {"values", QVariantList{"pending"}}});
        const auto draft = svc.uiDraft("project");
        auto check = svc.inspectProjectHandoffCopy(original);
        QVERIFY(check["ok"].toBool());
        QCOMPARE(check["scenarioCount"].toInt(), 1);
        const auto dest = svc.inspectProjectHandoffCopyDestination(target);
        QVERIFY(dest["ok"].toBool());
        const auto canonicalUrl = dest["url"].toUrl();
        for (const QString &id : {"source", "working", "demo-a", "pending"}) {
            QVERIFY(!svc.saveProjectHandoffCopy(check["token"].toString(), id, "New", canonicalUrl)["ok"].toBool());
            QVERIFY(!QFile::exists(target.toLocalFile()));
        }
        QVERIFY(put(record(data, "book-only"), "existing local book"));
        QVERIFY(!svc.saveProjectHandoffCopy(check["token"].toString(), "book-only", "New", canonicalUrl)["ok"].toBool());
        svc.cancelProjectHandoffCopy();
        QVERIFY(!svc.saveProjectHandoffCopy(check["token"].toString(), "new-2", "New", canonicalUrl)["ok"].toBool());
        QVERIFY(!QFile::exists(target.toLocalFile()));
        check = svc.inspectProjectHandoffCopy(original);
        QVERIFY(ProjectHandoff::write(original.toLocalFile(), ProjectHandoff::encode(base, sourceBook("source", false))).isEmpty());
        const auto changed = svc.saveProjectHandoffCopy(check["token"].toString(), "new-2", "New", canonicalUrl);
        QVERIFY(!changed["ok"].toBool());
        QVERIFY(changed["sourceChanged"].toBool());
        QVERIFY(!QFile::exists(target.toLocalFile()));
        QVERIFY(put(original.toLocalFile(), sourceBytes));
        QVERIFY(!svc.saveProjectHandoffCopy(check["token"].toString(), "new-2", "New", canonicalUrl)["ok"].toBool());
        check = svc.inspectProjectHandoffCopy(original);
        const auto done = svc.saveProjectHandoffCopy(check["token"].toString(), "new-2", "Vent TEST", canonicalUrl);
        QVERIFY2(done["ok"].toBool(), qPrintable(done["error"].toString()));
        QCOMPARE(svc.activeOfflineProject(), active.toVariantMap());
        QCOMPARE(svc.uiDraft("project"), draft);
        QCOMPARE(bytes(original.toLocalFile()), sourceBytes);
        QCOMPARE(bytes(record(data, "working")), kept);
        QVERIFY(!QFile::exists(record(data, "new-2")));
        QVERIFY(!svc.virtualBench()["connected"].toBool());
        const auto oldImport = svc.importProjectHandoff(importToken);
        QVERIFY(!oldImport["ok"].toBool());
        QVERIFY(!oldImport["error"].toString().contains("先检查")); // Copy did not cancel the separate token.
        SettingsService next(receiver.path(), 1000);
        QVERIFY(signIn(next, receiver));
        const auto review = next.inspectProjectHandoff(canonicalUrl);
        QVERIFY2(review["canImport"].toBool(), qPrintable(review["conflict"].toString()));
        const auto imported = next.importProjectHandoff(review["token"].toString());
        QVERIFY2(imported["ok"].toBool(), qPrintable(imported["error"].toString()));
        QCOMPARE(next.activeOfflineProject()["projectId"].toString(), "new-2");
        const auto loaded = next.loadScenarioBook();
        QVERIFY2(loaded["ok"].toBool(), qPrintable(loaded["error"].toString()));
        const auto book = loaded["document"].toMap();
        QCOMPARE(book["cases"].toList().size(), 1);
        QCOMPARE(book["reports"].toMap().size(), 0);
    }
    void destinationCollisionAndNoPartialWrite()
    {
        QTemporaryDir files;
        QVERIFY(files.isValid());
        const auto base = project("source");
        const auto original = files.filePath("source.fshandoff");
        QVERIFY(ProjectHandoff::write(original, ProjectHandoff::encode(base, sourceBook("source"))).isEmpty());
        const auto source = ProjectHandoff::read(original);
        QString error;
        const auto copy = ProjectHandoff::copyDocument(source, "new-2", "New", &error);
        QVERIFY2(error.isEmpty(), qPrintable(error));
        QCOMPARE(canonical(QUrl("https://example.org/x.fshandoff")), QString());
        QCOMPARE(canonical(url(files, "wrong.txt")), QString());
        QCOMPARE(canonical(url(files, "source.fshandoff")), QString());
        const auto path = canonical(url(files,"target.fshandoff"));
        QVERIFY(!path.isEmpty());
        QVERIFY(put(path,"keep target"));
        QVERIFY(!ProjectHandoff::writeNew(path, copy).isEmpty());
        QCOMPARE(bytes(path), QByteArray("keep target"));
        QVERIFY(QFile::remove(path));
#ifndef Q_OS_WIN
        const auto pathBytes = QFile::encodeName(path);
        QVERIFY(::symlink("not-created", pathBytes.constData()) == 0);
        QVERIFY(!ProjectHandoff::writeNew(path,copy).isEmpty());
        QVERIFY(QFileInfo(path).isSymLink());
        QVERIFY(QFile::remove(path));
#endif
        QVERIFY(!ProjectHandoff::writeNew(path, copy, [](){ return QStringLiteral("reject staged copy"); }).isEmpty());
        QVERIFY(!QFile::exists(path));
        QCOMPARE(QDir(files.path()).entryList({".firesystem-copy-*"}, QDir::Files | QDir::Hidden).size(), 0);
    }
    void concurrentProcessesPublishOneCompletePackage()
    {
        QTemporaryDir files;
        QVERIFY(files.isValid());
        const auto base = project("source");
        const auto src = files.filePath("source.fshandoff");
        QVERIFY(ProjectHandoff::write(src, ProjectHandoff::encode(base, sourceBook("source"))).isEmpty());
        const auto dst = canonical(url(files,"winner.fshandoff"));
        QVERIFY(!dst.isEmpty());
        const auto readyA = files.filePath("staged-a");
        const auto readyB = files.filePath("staged-b");
        const auto go = files.filePath("publish");
        QProcess a, b;
        const auto bin = QCoreApplication::applicationFilePath();
        a.start(bin, {"--copy-contender", src, dst, "candidate-a", readyA, go});
        b.start(bin, {"--copy-contender", src, dst, "candidate-b", readyB, go});
        QVERIFY(a.waitForStarted());
        QVERIFY(b.waitForStarted());
        QTRY_VERIFY_WITH_TIMEOUT(QFile::exists(readyA) && QFile::exists(readyB), 5000);
        QVERIFY(!QFile::exists(dst));
        QVERIFY(put(go,"go"));
        QVERIFY(a.state() == QProcess::NotRunning || a.waitForFinished(8000));
        QVERIFY(b.state() == QProcess::NotRunning || b.waitForFinished(8000));
        QCOMPARE(a.exitStatus(),QProcess::NormalExit);
        QCOMPARE(b.exitStatus(),QProcess::NormalExit);
        QVERIFY2((a.exitCode() == 0 && b.exitCode() == 17) || (a.exitCode() == 17 && b.exitCode() == 0),
                 qPrintable(QString("A: %1, B: %2").arg(a.exitCode()).arg(b.exitCode())));
        const auto winner = ProjectHandoff::read(dst);
        QVERIFY(winner.error.isEmpty());
        QCOMPARE(winner.project["projectId"].toString(), a.exitCode() == 0 ? "candidate-a" : "candidate-b");
        QCOMPARE(winner.book["cases"], sourceBook("source")["cases"]);
        QCOMPARE(QDir(files.path()).entryList({".firesystem-copy-*"},QDir::Files | QDir::Hidden).size(),0);
    }
};

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);
    const auto args = app.arguments();
    if (args.size() == 7 && args[1] == "--copy-contender") return writer(args);
    TestProjectCopy test;
    return QTest::qExec(&test, argc, argv);
}
#include "tst_project_copy.moc"
