#include "ReplayReceipt.h"
#include "ScenarioBook.h"

#include <QCryptographicHash>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QRegularExpression>

namespace FireSystem::ReplayReceipt {
namespace {
const auto format = QStringLiteral("firesystem.replay-receipt");
const auto algorithm = QStringLiteral("handoff-replay-v1");
constexpr int timelineMax = 10000000;

QString digest(const QJsonObject &value) { return ScenarioBook::digest(value); }

bool keys(const QJsonObject &o, std::initializer_list<const char *> names)
{
    if(o.size()!=int(names.size()))return false;
    for(const auto *n:names) if(!o.contains(n))return false;
    return true;
}

bool token(const QJsonValue &v, const QRegularExpression &re)
{
    return v.isString() && re.match(v.toString()).hasMatch();
}

bool sha(const QJsonValue &v)
{
    static const QRegularExpression re(QStringLiteral("\\A[0-9a-f]{64}\\z"));
    return token(v,re);
}

bool integer(const QJsonValue &v,int lo,int hi)
{
    const auto n=v.toInteger(qint64(lo)-1);
    return n>=lo && n<=hi;
}

bool oneOf(const QJsonValue &v,std::initializer_list<const char*> names)
{
    for(const auto *n:names) if(v==n)return true;
    return false;
}

QJsonObject project(const QJsonObject &raw)
{
    // Exclude user names, paths, timestamps, report text/metadata and arbitrary fields.
    return {{"projectId",raw["projectId"]},{"fileSha256",raw["fileSha256"]},
            {"scanMs",raw["scanMs"]},{"status",raw["status"]},
            {"executionComplete",raw["executionComplete"]},{"evidenceComplete",raw["evidenceComplete"]},
            {"observedThroughMs",raw["observedThroughMs"]},{"omittedRecords",raw["omittedRecords"].toInt()},
            {"detailSha256",digest(QJsonObject{{"reason",raw["reason"].toString()},{"location",raw["location"].toString()}})}};
}

QJsonObject assertion(const QJsonObject &raw,const QJsonObject &def)
{
    if(raw.isEmpty())return {{"status","notObserved"},{"timeMs",QJsonValue::Null},
                            {"observed","notObserved"},{"actualSha256",digest(QJsonObject{{"actual",""}})}};
    const auto status=raw["status"],time=raw["timeMs"],kind=def["kind"];
    QJsonValue observed="unresolved";
    if(status=="pass" || status=="fail") {
        if(kind=="output") {
            // Equality with the expectation tells us the actual boolean without
            // parsing translated display text or storing project output names.
            const bool on=(status=="pass") == def["on"].toBool();
            observed=on?"outputOn":"outputOff";
        } else if((kind=="occurs")==(status=="pass")) {
            observed="eventObserved";
        } else if(kind=="occurs" && (time.toInt()<def["fromMs"].toInt() || time.toInt()>def["toMs"].toInt())) {
            observed="eventOutside";
        } else {
            observed="notInWindow";
        }
    }
    return {{"status",status},{"timeMs",time},{"observed",observed},
            {"actualSha256",digest(QJsonObject{{"actual",raw["actual"].toString()}})}};
}

bool projectShape(const QJsonObject &p,int end)
{
    static const QRegularExpression id(QStringLiteral("\\A[A-Za-z0-9][A-Za-z0-9_.-]{0,47}\\z"));
    if(!keys(p,{"projectId","fileSha256","scanMs","status","executionComplete","evidenceComplete",
                "observedThroughMs","omittedRecords","detailSha256"})
        || !token(p["projectId"],id) || !sha(p["fileSha256"]) || !sha(p["detailSha256"])
        || !integer(p["scanMs"],1,1000) || !oneOf(p["status"],{"pass","fail","unknown","incompatible"})
        || !p["executionComplete"].isBool() || !p["evidenceComplete"].isBool()
        || !integer(p["observedThroughMs"],-1,end) || !integer(p["omittedRecords"],0,2000000))return false;
    if(p["evidenceComplete"].toBool() && (!p["executionComplete"].toBool()
        || p["observedThroughMs"]!=end || p["omittedRecords"]!=0))return false;
    if(p["status"]=="pass" && !p["evidenceComplete"].toBool())return false;
    if(p["status"]=="incompatible" && (p["executionComplete"].toBool() || p["observedThroughMs"]!=-1))return false;
    return true;
}

bool assertionShape(const QJsonObject &r,int end,const QJsonValue &kind)
{
    if(!keys(r,{"status","timeMs","observed","actualSha256"}) || !sha(r["actualSha256"])
        || !oneOf(r["status"],{"pass","fail","unknown","notObserved"})
        || (!r["timeMs"].isNull() && !integer(r["timeMs"],0,end)))return false;
    const auto status=r["status"],seen=r["observed"];
    if(status=="notObserved") return seen=="notObserved" && r["timeMs"].isNull();
    if(status=="unknown") return seen=="unresolved" && r["timeMs"].isNull();
    if(r["timeMs"].isNull())return false;
    if(kind=="output")return oneOf(seen,{"outputOn","outputOff"});
    return oneOf(seen,{"eventObserved","eventOutside","notInWindow"});
}

bool valid(const QJsonObject &o)
{
    static const QRegularExpression id(QStringLiteral("\\Acase-[1-9][0-9]?\\z"));
    if(!keys(o,{"algorithm","caseId","caseSha256","endMs","sampleCount","status","left","right","observations"})
        || o["algorithm"]!=algorithm || !token(o["caseId"],id) || !sha(o["caseSha256"])
        || !integer(o["endMs"],0,timelineMax) || !integer(o["sampleCount"],0,160)
        || !oneOf(o["status"],{"same","different","unknown","incompatible"}) || !o["observations"].isArray())return false;
    const auto l=o["left"].toObject(),r=o["right"].toObject();
    const int end=o["endMs"].toInt();
    if(!projectShape(l,end) || !projectShape(r,end))return false;
    const auto rows=o["observations"].toArray();
    if(rows.isEmpty() || rows.size()>ScenarioBook::maxExpectations)return false;
    int n=0;
    for(const auto &item:rows) {
        const auto row=item.toObject();
        const auto kind=row["kind"];
        if(!keys(row,{"number","kind","left","right","relation"}) || row["number"]!=++n
            || !oneOf(kind,{"occurs","absent","output"}) || !oneOf(row["relation"],{"same","different","unknown"})
            || !assertionShape(row["left"].toObject(),end,kind) || !assertionShape(row["right"].toObject(),end,kind))return false;
    }
    return true;
}

QString firstDifference(const QJsonObject &a,const QJsonObject &b)
{
    for(const auto *key:{"algorithm","caseId","caseSha256","endMs","sampleCount","status"})
        if(a[key]!=b[key]) return QString::fromLatin1(key);
    for(const auto *side:{"left","right"}) {
        const auto ap=a[side].toObject(),bp=b[side].toObject();
        for(const auto *key:{"projectId","fileSha256","scanMs","status","executionComplete","evidenceComplete",
                            "observedThroughMs","omittedRecords","detailSha256"})
            if(ap[key]!=bp[key])return QString::fromLatin1(side)+"."+QString::fromLatin1(key);
    }
    const auto ar=a["observations"].toArray(),br=b["observations"].toArray();
    if(ar.size()!=br.size())return QStringLiteral("observations");
    for(qsizetype i=0;i<ar.size();++i)
        if(ar[i]!=br[i])return QStringLiteral("observations[%1]").arg(i+1);
    return {};
}
} // namespace

QJsonObject observation(const QJsonObject &replay)
{
    QJsonArray rows;
    for(const auto &item:replay["assertions"].toArray()) {
        const auto row=item.toObject(), def=row["assertion"].toObject();
        rows.append(QJsonObject{{"number",row["number"]},{"kind",def["kind"]},
             {"left",assertion(row["left"].toObject(),def)},{"right",assertion(row["right"].toObject(),def)},
             {"relation",row["change"]}});
    }
    QJsonObject out{{"algorithm",algorithm},{"caseId",replay["caseId"]},{"caseSha256",replay["caseSha256"]},
        {"endMs",replay["endMs"]},{"sampleCount",replay["sampleCount"]},{"status",replay["status"]},
        {"left",project(replay["left"].toObject())},{"right",project(replay["right"].toObject())},{"observations",rows}};
    return valid(out)?out:QJsonObject{};
}

QByteArray encode(const QJsonObject &o)
{
    if(!valid(o))return {};
    return QJsonDocument(QJsonObject{{"format",format},{"version",1},{"observation",o},{"contentSha256",digest(o)}})
        .toJson(QJsonDocument::Compact);
}

Record decode(const QByteArray &bytes)
{
    if(bytes.isEmpty() || bytes.size()>maxBytes) return {{},{},QStringLiteral("凭条为空或超出大小限制")};
    QJsonParseError e;
    const auto doc=QJsonDocument::fromJson(bytes,&e).object();
    if(e.error!=QJsonParseError::NoError || !keys(doc,{"format","version","observation","contentSha256"})
        || doc["format"]!=format || doc["version"]!=1)
        return {{},{},QStringLiteral("不是受支持的离线凭条，或文件已损坏")};
    const auto o=doc["observation"].toObject();
    if(!valid(o) || doc["contentSha256"]!=digest(o))return {{},{},QStringLiteral("凭条字段或摘要不一致")};
    // Only accept the v1 form we write. A parser may otherwise discard
    // duplicate object keys, creating conflicting interpretations of a receipt.
    if(bytes.trimmed()!=encode(o))return {{},{},QStringLiteral("凭条不是规范格式，请使用原始导出文件")};
    return {o,QCryptographicHash::hash(bytes,QCryptographicHash::Sha256),{}};
}

Record read(const QString &path)
{
    const QFileInfo f(path);
    QFile file(path);
    if(!f.isNativePath() || !f.isFile() || f.isSymLink() || f.isJunction() || !file.open(QIODevice::ReadOnly))
        return {{},{},QStringLiteral("不能读取本地凭条文件")};
    const auto bytes=file.read(maxBytes+1);
    if(file.error()!=QFileDevice::NoError) return {{},{},QStringLiteral("凭条读取失败")};
    return decode(bytes);
}

QJsonObject compare(const QJsonObject &recorded,const QJsonObject &rerun)
{
    if(!valid(recorded) || !valid(rerun)) return {{"status","unverifiable"},{"location",""}};
    const auto difference=firstDifference(recorded,rerun);
    if(!difference.isEmpty())return {{"status","different"},{"location",difference}};
    // A reproduced partial journal may confirm particular failures, but cannot
    // justify that all observations have been independently verified.
    if(oneOf(rerun["status"],{"unknown","incompatible"}))return {{"status","unverifiable"},{"location","evidence"}};
    return {{"status","matched"},{"location",""}};
}
} // namespace FireSystem::ReplayReceipt
