// Laboratory substitute. Uses current private working directory only. No
// vendor DLL, real probes, devices or external network.
#include <QCoreApplication>
#include <QFile>
#include <QThread>
int main(int n,char**v){QCoreApplication app(n,v);const auto args=app.arguments();
    if(!args.contains("-ExitOnError")||!args.endsWith("session.jlink"))return 4;
    QFile strategy("session.jlink"),src("image.bin"),dst("readback.bin");
    if(!strategy.open(QIODevice::ReadOnly)||!strategy.readAll().contains("verifybin image.bin ")||!src.open(QIODevice::ReadOnly))return 5;
    const auto fault=qgetenv("FIRESYSTEM_TEST_PROBE_FAULT");if(fault=="exit")return 2;if(fault=="timeout"){QThread::msleep(1000);return 3;}
    auto bytes=src.readAll();if(fault=="corrupt"&&!bytes.isEmpty())bytes[0]^=1;
    return dst.open(QIODevice::WriteOnly)&&dst.write(bytes)==bytes.size()?0:6;
}
