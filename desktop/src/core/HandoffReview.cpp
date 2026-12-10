#include "HandoffReview.h"

#include "ProjectComparison.h"
#include "HandoffReplay.h"

#include <QCryptographicHash>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QSet>
#include <algorithm>

namespace FireSystem {
namespace {
QString sourcePath(const QUrl &url)
{
    if (!url.isLocalFile() || !url.host().isEmpty()) return {};
    const auto path = QDir::fromNativeSeparators(url.toLocalFile());
    if (!QDir::isAbsolutePath(path) || path.startsWith("//") || path.startsWith("\\")
        || !path.endsWith(".fshandoff", Qt::CaseInsensitive)) return {};
    return QDir::cleanPath(path);
}

QByteArray fileDigest(const QString &path)
{
    const QFileInfo info(path);
    QFile file(path);
    if (!info.isFile() || info.isSymLink() || !file.open(QIODevice::ReadOnly)
        || file.size() > ProjectHandoff::maxBytes) return {};
    const auto bytes = file.read(ProjectHandoff::maxBytes+1);
    if (file.error()!=QFileDevice::NoError || bytes.isEmpty() || bytes.size()>ProjectHandoff::maxBytes)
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
    return {{"sources",sources},{"canCompare",ready},{"compared",m_compared && ready},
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
    if (!ready) m_replay.clear();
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
        else clearResult();
    } else if (m_sources[0].status=="stale" || m_sources[1].status=="stale") {
        clearResult();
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
    if (found) {
        clearResult();
        m_replay.clear();
        startWatch();
        emit changed();
    }
}

void HandoffReview::reset()
{
    m_sources={};
    m_replayCase.clear();
    m_replay.clear();
    clearResult();
    m_settle.stop();
    startWatch();
    emit changed();
}
}
