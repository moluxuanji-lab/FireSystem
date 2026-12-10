#include "HandoffReview.h"

#include "ProjectComparison.h"
#include "HandoffReplay.h"
#include "NewLocalDocument.h"
#include "ScenarioBook.h"

#include <QCryptographicHash>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QSet>
#include <algorithm>

namespace FireSystem {
namespace {
QString sourcePath(const QUrl &url, const QString &suffix=QStringLiteral(".fshandoff"))
{
    if (!url.isLocalFile() || !url.host().isEmpty()) return {};
    const auto path = QDir::fromNativeSeparators(url.toLocalFile());
    if (!QDir::isAbsolutePath(path) || path.startsWith("//") || path.startsWith("\\")
        || !path.endsWith(suffix, Qt::CaseInsensitive)) return {};
    return QDir::cleanPath(path);
}

QByteArray fileDigest(const QString &path,int limit=ProjectHandoff::maxBytes)
{
    const QFileInfo info(path);
    QFile file(path);
    if (!info.isFile() || info.isSymLink() || !file.open(QIODevice::ReadOnly)
        || info.isJunction() || file.size() > limit) return {};
    const auto bytes = file.read(limit+1);
    if (file.error()!=QFileDevice::NoError || bytes.isEmpty() || bytes.size()>limit)
        return {};
    return QCryptographicHash::hash(bytes,QCryptographicHash::Sha256);
}
}

HandoffReview::HandoffReview(QObject *parent) : QObject(parent)
{
    m_settle.setSingleShot(true);
    m_settle.setInterval(100);
    m_poll.setInterval(1250);
    connect(&m_watch,&QFileSystemWatcher::fileChanged,this,[this]{m_settle.start();});
    connect(&m_watch,&QFileSystemWatcher::directoryChanged,this,[this]{m_settle.start();});
    connect(&m_settle,&QTimer::timeout,this,&HandoffReview::recheck);
    connect(&m_poll,&QTimer::timeout,this,&HandoffReview::recheck);
}

QVariantMap HandoffReview::state() const
{
    QVariantList sources;
    bool ready = true;
    for (const auto &s : m_sources) {
        auto side = s.summary;
        side["status"]=s.status;
        side["error"]=s.error;
        side["sourcePath"]=s.path;
        side["fileName"]=QFileInfo(s.path).fileName();
        ready=ready && s.status=="verified";
        sources.append(side);
    }
    int total=0;
    for (const auto &s : m_groups) total+=s.toMap()["rows"].toList().size();
    const bool receiptReady=!m_receipt.observation.isEmpty() && m_receiptError.isEmpty();
    const bool hasReplay=ready && m_replay.contains("caseId") && m_replay.value("assertionCount").toInt()>0;
    const QVariantMap receipt{{"fileName",QFileInfo(m_receiptPath).fileName()},
        {"fileSha256",QString::fromLatin1(m_receipt.fileSha256.toHex())},
        {"recorded",m_receipt.observation.toVariantMap()},
        {"error",m_receiptError},{"verification",m_receiptCheck},
        {"canVerify",receiptReady && ready},
        {"exactSources",receiptReady && ready && exactReceiptSources(m_receipt.observation)}};
    return {{"receipt",receipt},{"canSaveReceipt",hasReplay},{"sources",sources},{"canCompare",ready},{"compared",m_compared && ready},
            {"sameId",m_sameId},{"groups",m_groups},{"changeCount",total},{"error",m_error},
            {"replayCases",m_sources[0].status=="verified"?m_sources[0].summary.value("replayCases"):QVariantList{}},
            {"replayCaseId",m_replayCase},{"canReplay",ready&&!m_replayCase.isEmpty()},
            {"replay",ready?m_replay:QVariantMap{}}};
}

void HandoffReview::clearResult()
{
    m_compared=false;
    m_sameId=false;
    m_groups.clear();
    m_error.clear();
}

void HandoffReview::startWatch()
{
    const auto files=m_watch.files();
    const auto dirs=m_watch.directories();
    if (!files.isEmpty()) m_watch.removePaths(files);
    if (!dirs.isEmpty()) m_watch.removePaths(dirs);
    QSet<QString> paths;
    for (const auto &s : m_sources) if (s.status=="verified") {
        const QFileInfo info(s.path);
        if (info.isFile()) paths.insert(s.path);
        if (info.absoluteDir().exists()) paths.insert(info.absolutePath());
    }
    if(!m_receipt.fileSha256.isEmpty() && m_receiptError.isEmpty()) {
        const QFileInfo info(m_receiptPath);
        if(info.isFile())paths.insert(m_receiptPath);
        if(info.absoluteDir().exists())paths.insert(info.absolutePath());
    }
    if (!paths.isEmpty()) {
        m_watch.addPaths(paths.values());
        if (!m_poll.isActive()) m_poll.start();
    } else {
        m_poll.stop();
    }
}

void HandoffReview::choose(int side,const QUrl &url)
{
    if (side<0 || side>=sides) return;
    clearResult();
    m_replay.clear();
    invalidateReceiptCheck();
    if (side==0) m_replayCase.clear();
    auto &s=m_sources[side];
    s={};
    s.path=sourcePath(url);
    const QFileInfo info(s.path);
    if (s.path.isEmpty() || info.isSymLink()) {
        s.status="rejected";
        s.error=QStringLiteral("请选择本机普通 .fshandoff 文件");
    } else {
        const auto b=ProjectHandoff::read(s.path);
        if (!b.error.isEmpty()) {
            s.status="rejected";
            s.error=b.error;
        } else {
            s.digest=b.fileSha256;
            s.status="verified";
            const auto scope=ProjectHandoff::encode(b.project,b.book)["integrity"].toObject();
            QVariantList replayCases;
            if (side == 0) for (const auto &entry : b.book["cases"].toArray()) {
                const auto c = entry.toObject();
                replayCases.append(QVariantMap{{"id", c["id"].toString()}, {"name", c["name"].toString()},
                    {"endMs", c["endMs"].toInt()}, {"sampleCount", c["samples"].toArray().size()},
                    {"expectationCount", c["expectations"].toArray().size()}});
            }
            s.summary={{"projectId",b.project["projectId"].toString()},{"projectName",b.project["name"].toString()},
                       {"replayCases",replayCases},
                       {"scenarioCount",b.book["cases"].toArray().size()},{"scope",scope.toVariantMap()},
                       {"sha256",QString::fromLatin1(s.digest.toHex())}};
        }
    }
    startWatch();
    emit changed();
}

void HandoffReview::clear(int side,bool cancelled)
{
    if (side<0 || side>=sides) return;
    m_sources[side]={};
    if (cancelled) m_sources[side].status=QStringLiteral("cancelled");
    clearResult();
    m_replay.clear();
    invalidateReceiptCheck();
    if (side==0) m_replayCase.clear();
    startWatch();
    emit changed();
}

void HandoffReview::rejectChanged(Selected &s)
{
    // Keep path and prior identity for troubleshooting, never the result.
    s.status=QStringLiteral("stale");
    s.error=QStringLiteral("此文件已变更或无法读取。请重新选择并检查，之前的比较已撤下。");
}

bool HandoffReview::readPair(std::array<ProjectHandoff::Bundle, sides> &snapshots)
{
    bool ready=true;
    for (int i=0; i<sides; ++i) {
        auto &s=m_sources[i];
        if (s.status!="verified") { ready=false; continue; }
        if (QFileInfo(s.path).isSymLink()) {
            rejectChanged(s);
            ready=false;
            continue;
        }
        snapshots[i]=ProjectHandoff::read(s.path);
        const auto &b=snapshots[i];
        if (!b.error.isEmpty() || b.fileSha256!=s.digest) {
            rejectChanged(s);
            ready=false;
        }
    }
    // Guard both endpoints after the two reads; don't combine a snapshot with
    // an endpoint already replaced while the other file was being loaded.
    return ready && stillCurrent();
}

bool HandoffReview::stillCurrent()
{
    bool ready=true;
    for (auto &s : m_sources) {
        if (s.status!="verified") {ready=false;continue;}
        if (fileDigest(s.path)!=s.digest) {
            rejectChanged(s);
            ready=false;
        }
    }
    return ready;
}

void HandoffReview::compare()
{
    clearResult();
    std::array<ProjectHandoff::Bundle,sides> snapshots;
    const bool ready=readPair(snapshots);
    if (!ready) {m_replay.clear();invalidateReceiptCheck();}
    if (ready) {
        m_groups=ProjectComparison::groups(snapshots[0],snapshots[1]);
        const bool empty=std::all_of(m_groups.cbegin(),m_groups.cend(),[](const auto &g) {
            return g.toMap()["rows"].toList().isEmpty();
        });
        if (empty && (snapshots[0].project!=snapshots[1].project || snapshots[0].book["cases"]!=snapshots[1].book["cases"])) {
            m_groups.clear();
            m_error=QStringLiteral("发现定义差异，但不能可靠分组显示。暂不作相同结论。");
        } else {
            m_sameId=snapshots[0].project["projectId"]==snapshots[1].project["projectId"];
            m_compared=true;
        }
    }
    startWatch();
    emit changed();
}

void HandoffReview::selectReplayCase(const QString &id)
{
    const auto cases = m_sources[0].summary.value("replayCases").toList();
    const bool valid = m_sources[0].status=="verified" && std::any_of(cases.cbegin(),cases.cend(),
        [&id](const auto &item){return item.toMap().value("id").toString()==id;});
    const auto selection = valid ? id : QString();
    if (selection==m_replayCase) return;
    m_replayCase=selection;
    m_replay.clear();
    invalidateReceiptCheck();
    emit changed();
}

void HandoffReview::replay()
{
    m_replay.clear();
    std::array<ProjectHandoff::Bundle,sides> snapshots;
    if (readPair(snapshots) && !m_replayCase.isEmpty()) {
        const auto result=HandoffReplay::run(snapshots[0],snapshots[1],m_replayCase);
        // Results are evidence of the two captured snapshots, not of any
        // subsequently altered disk file. Recheck again before displaying.
        if (stillCurrent()) m_replay=result.toVariantMap();
        else {clearResult();invalidateReceiptCheck();}
    } else if (m_sources[0].status=="stale" || m_sources[1].status=="stale") {
        clearResult();
        invalidateReceiptCheck();
    }
    startWatch();
    emit changed();
}

bool HandoffReview::exactReceiptSources(const QJsonObject &o) const
{
    return o["left"].toObject()["fileSha256"]==QString::fromLatin1(m_sources[0].digest.toHex())
        && o["right"].toObject()["fileSha256"]==QString::fromLatin1(m_sources[1].digest.toHex());
}

void HandoffReview::invalidateReceiptCheck() { m_receiptCheck.clear(); }

bool HandoffReview::receiptStillCurrent()
{
    if(!m_receiptError.isEmpty() || m_receipt.fileSha256.isEmpty())return false;
    if(fileDigest(m_receiptPath,ReplayReceipt::maxBytes)==m_receipt.fileSha256)return true;
    m_receiptError=QStringLiteral("凭条文件已变更或无法读取，请重新打开；之前的复核已撤下。");
    invalidateReceiptCheck();
    return false;
}

QVariantMap HandoffReview::saveReceipt(const QUrl &url)
{
    const auto captured=ReplayReceipt::observation(QJsonObject::fromVariantMap(m_replay));
    const auto bytes=ReplayReceipt::encode(captured);
    if(bytes.isEmpty())return {{"ok",false},{"error",QStringLiteral("请先复跑当前两份包，所选工况要有至少一条预期。")}};
    auto verifySource=[this,&captured] {
        if(stillCurrent() && exactReceiptSources(captured))return QString();
        m_replay.clear();clearResult();invalidateReceiptCheck();
        startWatch();emit changed();
        return QStringLiteral("原包已变更或无法读取，凭条未保存。");
    };
    const auto invalid=verifySource();
    if(!invalid.isEmpty())return {{"ok",false},{"error",invalid}};
    const auto extension=QString::fromLatin1(ReplayReceipt::suffix);
    QString error;
    const auto path=NewLocalDocument::destination(sourcePath(url,extension),extension,&error);
    if(!path.isEmpty())error=NewLocalDocument::publish(path,extension,bytes,verifySource);
    return {{"ok",error.isEmpty()},{"error",error},{"fileName",error.isEmpty()?QFileInfo(path).fileName():QString()}};
}

void HandoffReview::openReceipt(const QUrl &url)
{
    m_receiptPath=sourcePath(url,QString::fromLatin1(ReplayReceipt::suffix));
    m_receipt=m_receiptPath.isEmpty()
        ?ReplayReceipt::Record{{},{},QStringLiteral("请选择本地 .fsreceipt 凭条")}
        :ReplayReceipt::read(m_receiptPath);
    m_receiptError=m_receipt.error;
    invalidateReceiptCheck();
    startWatch();
    emit changed();
}

void HandoffReview::clearReceipt()
{
    m_receipt={};m_receiptPath.clear();m_receiptError.clear();invalidateReceiptCheck();
    startWatch();emit changed();
}

void HandoffReview::verifyReceipt()
{
    invalidateReceiptCheck();
    std::array<ProjectHandoff::Bundle,sides> snapshots;
    auto unavailable=[this](const QString &why) {
        m_receiptCheck={{"status","unverifiable"},{"reason",why}};
    };
    if(!receiptStillCurrent()) {
        unavailable(QStringLiteral("没有当前可读取的历史凭条。"));
    } else if(!readPair(snapshots)) {
        m_replay.clear();clearResult();
        unavailable(QStringLiteral("请重新检查左、右两份原包，确保未被替换。"));
    } else if(!exactReceiptSources(m_receipt.observation)) {
        unavailable(QStringLiteral("所选左右文件与凭条摘要不同；请按凭条记录的顺序选择两份原包。"));
    } else {
        const auto logged=m_receipt.observation;
        const auto id=logged["caseId"].toString();
        QJsonObject scenario;
        for(const auto &candidate:snapshots[0].book["cases"].toArray()) {
            const auto c=candidate.toObject();
            if(c["id"]==id){scenario=c;break;}
        }
        if(scenario.isEmpty() || ScenarioBook::digest(scenario)!=logged["caseSha256"]) {
            unavailable(QStringLiteral("不能在左侧原包找到这份凭条的工况摘要。"));
        } else {
            const auto fresh=ReplayReceipt::observation(HandoffReplay::run(snapshots[0],snapshots[1],id));
            const bool pairCurrent=stillCurrent(), recordCurrent=receiptStillCurrent();
            if(!pairCurrent || !recordCurrent) {
                if(!pairCurrent){m_replay.clear();clearResult();}
                unavailable(QStringLiteral("复核期间原包或凭条发生变化，旧核对证据已撤下。"));
            } else {
                m_receiptCheck=ReplayReceipt::compare(logged,fresh).toVariantMap();
                m_receiptCheck["rerun"]=fresh.toVariantMap();
            }
        }
    }
    startWatch();
    emit changed();
}

void HandoffReview::recheck()
{
    bool found=false;
    for (auto &s : m_sources) {
        if (s.status=="verified" && fileDigest(s.path)!=s.digest) {
            rejectChanged(s);
            found=true;
        }
    }
    const bool wasReceiptCurrent=!m_receipt.fileSha256.isEmpty() && m_receiptError.isEmpty();
    const bool recordChanged=wasReceiptCurrent && !receiptStillCurrent();
    if (found || recordChanged) {
        if(found) {clearResult();m_replay.clear();invalidateReceiptCheck();}
        startWatch();
        emit changed();
    }
}

void HandoffReview::reset()
{
    m_sources={};
    m_receipt={};m_receiptPath.clear();m_receiptError.clear();invalidateReceiptCheck();
    m_replayCase.clear();
    m_replay.clear();
    clearResult();
    m_settle.stop();
    startWatch();
    emit changed();
}
}
