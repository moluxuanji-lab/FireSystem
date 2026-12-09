#include <QApplication>
#include <QQmlApplicationEngine>
#include <QStandardPaths>
#include <QtQml/qqmlextensionplugin.h>

#ifdef FLUENTUI_BUILD_STATIC_LIB
Q_IMPORT_QML_PLUGIN(FluentUIPlugin)
#include <FluentUI.h>
#endif
Q_IMPORT_QML_PLUGIN(FireSystem_UIPlugin)

#include "core/SettingsService.h"
#include "core/GraphPreview.h"
#include "core/ProjectImage.h"
#include <QFile>
#include <QJsonDocument>
#include <cstdio>
#include <cstring>

int main(int argc, char *argv[])
{
    if(argc==2 && (!std::strcmp(argv[1],"--compile-simulation")||!std::strcmp(argv[1],"--replay-simulation")||!std::strcmp(argv[1],"--compile-project-simulation"))) {
        QFile in,out;
        if(!in.open(stdin,QIODevice::ReadOnly)||!out.open(stdout,QIODevice::WriteOnly))return 2;
        const auto bytes=in.read(256*1024+1);if(bytes.size()>256*1024)return 3;
        QJsonParseError error;const auto doc=QJsonDocument::fromJson(bytes,&error);
        if(error.error!=QJsonParseError::NoError||!doc.isObject())return 3;
        if(!std::strcmp(argv[1],"--replay-simulation")){
            const auto o=doc.object();if(!o["graph"].isObject()||!o["changes"].isArray()||!o["endMs"].isDouble())return 3;
            const auto r=FireSystem::GraphPreview::replay(o["graph"].toObject(),o["changes"].toArray(),o["endMs"].toInt(-1));
            const auto result=QJsonDocument(r).toJson(QJsonDocument::Compact);return out.write(result)==result.size()&&out.flush()?0:5;
        }
        const auto image=!std::strcmp(argv[1],"--compile-project-simulation")?FireSystem::compileSimulationProject(doc.object()):FireSystem::GraphPreview::compileImage(doc.object());
        if(image.isEmpty()){std::fputs("Invalid simulation graph.\n",stderr);return 4;}
        const auto hex=image.toHex()+'\n';return out.write(hex)==hex.size()&&out.flush()?0:5;
    }
#ifdef Q_OS_WIN
    if (qEnvironmentVariableIsEmpty("QT_QPA_PLATFORM")) {
        qputenv("QT_QPA_PLATFORM", "windows:darkmode=2");
    }
#endif
    qputenv("QT_QUICK_CONTROLS_STYLE", "Basic");

    QApplication app(argc, argv);
    QCoreApplication::setApplicationName(QStringLiteral(APP_NAME));
    QCoreApplication::setApplicationVersion(QStringLiteral(APP_VERSION));

    const QString storageDir = QStandardPaths::writableLocation(QStandardPaths::AppConfigLocation);
    FireSystem::SettingsService settingsService(storageDir);

    QQmlApplicationEngine engine;
#ifdef FLUENTUI_BUILD_STATIC_LIB
    FluentUI::registerTypes(&engine);
#endif
    engine.setInitialProperties({
        {QStringLiteral("service"), QVariant::fromValue(&settingsService)},
    });
    QObject::connect(
        &engine,
        &QQmlApplicationEngine::objectCreationFailed,
        &app,
        []() { QCoreApplication::exit(-1); },
        Qt::QueuedConnection);
    engine.loadFromModule("FireSystem.UI", "Main");

    return app.exec();
}
