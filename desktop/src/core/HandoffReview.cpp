#include "HandoffReview.h"

#include "ProjectComparison.h"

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
            {"sameId",m_sameId},{"groups",m_groups},{"changeCount",total},{"error",m_error}};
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
            s.summary={{"projectId",b.project["projectId"].toString()},{"projectName",b.project["name"].toString()},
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
    startWatch();
    emit changed();
}

void HandoffReview::rejectChanged(Selected &s)
{
    // Keep path and prior identity for troubleshooting, never the result.
    s.status=QStringLiteral("stale");
    s.error=QStringLiteral("此文件已变更或无法读取。请重新选择并检查，之前的比较已撤下。");
}

void HandoffReview::compare()
{
    clearResult();
    std::array<ProjectHandoff::Bundle,sides> snapshots;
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
    // Guard both endpoints after the two reads: no mixed snapshots if one of
    // the selected files was replaced while the other endpoint was being read.
    if (ready) for (auto &s : m_sources) {
        if (fileDigest(s.path)!=s.digest) {
            rejectChanged(s);
            ready=false;
        }
    }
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
        startWatch();
        emit changed();
    }
}

void HandoffReview::reset()
{
    m_sources={};
    clearResult();
    m_settle.stop();
    startWatch();
    emit changed();
}
}
