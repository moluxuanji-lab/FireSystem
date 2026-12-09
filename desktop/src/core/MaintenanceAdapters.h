#pragma once
#include <QByteArray>
#include <QString>
#include <QStringList>
#include <QVariantMap>
#include <functional>
namespace FireSystem::Maintenance {
/* A provider owns its transport. This program registers only in-memory
 * executors. None of these classes starts processes, opens sockets or devices. */
struct ProbePlan {
    QStringList commanderArguments;
    QByteArray commanderScript;
    QByteArray requestedBytes;
};
struct ProbeReceipt {bool finished=false;int exitCode=-1;QByteArray readback;};
using ProbeRun=std::function<ProbeReceipt(const ProbePlan &)>;
QVariantMap programFixture(const QByteArray &bytes,const ProbeRun &executor);

struct ClassicCanFrame {quint32 id=0;bool extended=false;quint32 bitrate=0;QByteArray bytes;};
using CanInject=std::function<QVariantMap(const ClassicCanFrame &)>;
QVariantMap receiveWith(const ClassicCanFrame &frame,const CanInject &receiver);

/* Bounded NVT line mode: supports CRLF, CR NUL, quoted IAC, rejection of
 * unimplemented options and skipping subnegotiation, including split frames. */
class TelnetDecoder {
public:
    bool feed(const QByteArray &bytes);
    bool complete() const;
    QByteArray text()const{return output;}
    QByteArray replies()const{return reply;}
private:
    enum State{Normal,CR,Command,Option,Sub,SubIac};State state=Normal;
    uchar optionVerb=0;QByteArray output,reply;int budget=0;bool failed=false;
};
QByteArray nvtLines(const QStringList &lines);
QByteArray readOnlyCommand(const QString &line);
}
