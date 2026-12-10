#include <QJsonArray>
#include <QtQuickTest>
#include <QQmlEngine>
#include <QQmlContext>
#include <QFile>
#include <QFileInfo>
#include <QSaveFile>
#include <QDir>
#include <QJsonDocument>
#include <QJsonObject>
#include <QTemporaryDir>
#include <QHash>
#include <QUrl>
#include <QtQml/qqmlextensionplugin.h>
#include <memory>
#include <vector>

#ifdef FLUENTUI_BUILD_STATIC_LIB
Q_IMPORT_QML_PLUGIN(FluentUIPlugin)
#include <FluentUI.h>
#endif
Q_IMPORT_QML_PLUGIN(FireSystem_UIPlugin)

#include "core/SettingsService.h"

class SettingsTestFactory : public QObject
{
    Q_OBJECT

public:
    explicit SettingsTestFactory(QObject *parent = nullptr)
        : QObject(parent)
    {
        qputenv("QT_QUICK_CONTROLS_STYLE", "Basic");
    }

    Q_INVOKABLE QString evidenceDir() const { return qEnvironmentVariable("FIRESYSTEM_QML_EVIDENCE_DIR"); }
    Q_INVOKABLE QUrl evidenceFile(const QString &name) const
    {
        if(evidenceDir().isEmpty() || QFileInfo(name).fileName()!=name) return {};
        return QUrl::fromLocalFile(QDir(evidenceDir()).filePath(name));
    }
    Q_INVOKABLE QObject *createService()
    {
        auto dir = std::make_unique<QTemporaryDir>();
        auto svc = std::make_unique<FireSystem::SettingsService>(dir->path(), 1000, this);
        QObject *ptr = svc.get();
        m_auditFiles.insert(ptr,dir->filePath("virtual-session.simlog.json"));
        m_dirs.push_back(std::move(dir));
        m_services.push_back(std::move(svc));
        return ptr;
    }

    Q_INVOKABLE QObject *createPersistentScenarioService()
    {
        if (evidenceDir().isEmpty()) return nullptr;
        const QString storage = QDir(evidenceDir()).filePath("scenario-ui-storage");
        if (!QDir().mkpath(storage)) return nullptr;
        auto svc = std::make_unique<FireSystem::SettingsService>(storage, 1000, this);
        auto *ptr = svc.get();
        m_services.push_back(std::move(svc));
        return ptr;
    }

    Q_INVOKABLE QObject *createCleanHandoffService(const QString &side)
    {
        if (evidenceDir().isEmpty() || (side!="author" && side!="reader" && side!="copier" && side!="copyReader")) return nullptr;
        const QString storage = QDir(evidenceDir()).filePath("handoff-"+side);
        if (QFileInfo::exists(storage) || !QDir().mkpath(storage)) return nullptr;
        auto svc = std::make_unique<FireSystem::SettingsService>(storage, 1000, this);
        auto *ptr = svc.get();
        m_services.push_back(std::move(svc));
        return ptr;
    }

    Q_INVOKABLE bool blockAuditFile(QObject *svc)
    {
        const QString path=m_auditFiles.value(svc);
        if(path.isEmpty()||!QFile::rename(path,path+".saved-fixture"))return false;
        return QDir().mkdir(path);
    }

    Q_INVOKABLE QString newTempFileUrl(const QString &fileName)
    {
        if (m_dirs.empty()) {
            m_dirs.push_back(std::make_unique<QTemporaryDir>());
        }
        return QUrl::fromLocalFile(m_dirs.back()->filePath(fileName)).toString();
    }

    Q_INVOKABLE QString newSimulationJournalFile()
    {
        const QUrl url(newTempFileUrl(QStringLiteral("offline.simlog.json")));
        QJsonArray rows;
        for (int n = 0; n < 13; ++n)
            rows.append(QJsonObject{{"timeMs", n}, {"level", "info"}, {"source", "fixture"},
                                    {"event", "sample"}, {"detail", "<b>raw</b>"}});
        const QJsonObject content{{"format", "firesystem.simulation-journal"}, {"version", 1},
                                  {"simulated", true}, {"records", rows}};
        QFile out(url.toLocalFile());
        if (!out.open(QIODevice::WriteOnly)) return {};
        const QByteArray bytes = QJsonDocument(content).toJson();
        if (out.write(bytes) != bytes.size()) return {};
        out.close();
        return url.toString();
    }

    Q_INVOKABLE bool replaceReviewFixture(const QString &fixtureName)
    {
        // The test may replace only its disposable copy, never either original.
        if (!fixtureName.isEmpty() && fixtureName!="left.fshandoff" && fixtureName!="right.fshandoff") return false;
        const auto target=evidenceFile("replacement-copy.fshandoff").toLocalFile();
        if (target.isEmpty()) return false;
        QByteArray data("{cut-off");
        if (!fixtureName.isEmpty()) {
            QFile source(evidenceFile(fixtureName).toLocalFile());
            if (!source.open(QIODevice::ReadOnly)) return false;
            data=source.readAll();
        }
        QSaveFile file(target);
        return file.open(QIODevice::WriteOnly)&&file.write(data)==data.size()&&file.commit();
    }

    Q_INVOKABLE QVariantMap readJsonFile(const QString &urlOrPath)
    {
        QFile f(FireSystem::SettingsService::resolveLocalPath(urlOrPath));
        if (!f.open(QIODevice::ReadOnly)) return {};
        return QJsonDocument::fromJson(f.readAll()).object().toVariantMap();
    }

private:
    QHash<QObject *,QString> m_auditFiles;
    std::vector<std::unique_ptr<QTemporaryDir>> m_dirs;
    std::vector<std::unique_ptr<FireSystem::SettingsService>> m_services;
};

class SettingsQuickTestSetup : public QObject
{
    Q_OBJECT

public slots:
    void qmlEngineAvailable(QQmlEngine *engine)
    {
#ifdef FLUENTUI_BUILD_STATIC_LIB
        FluentUI::registerTypes(engine);
#endif
        engine->rootContext()->setContextProperty(QStringLiteral("SettingsTestFactory"), &m_factory);
    }

private:
    SettingsTestFactory m_factory;
};

QUICK_TEST_MAIN_WITH_SETUP(tst_settings_ui, SettingsQuickTestSetup)

#include "tst_settings_main.moc"
