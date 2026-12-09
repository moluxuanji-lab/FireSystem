#include "OfflineProject.h"
#include "WorkflowPreview.h"
#include "GraphPreview.h"
#include "ProjectBindings.h"

#include <QJsonArray>
#include <QRegularExpression>
#include <QSet>
#include <algorithm>
#include <optional>

namespace FireSystem::OfflineProject {
namespace {
bool exact(const QJsonObject &o, std::initializer_list<const char *> keys) {
    if (o.size()!=int(keys.size())) return false;
    for (auto k: keys) if (!o.contains(k)) return false;
    return true;
}
bool in(const QJsonValue &v, std::initializer_list<int> allowed) {
    const qint64 n=v.toInteger(-1);
    return std::find(allowed.begin(),allowed.end(),n)!=allowed.end();
}
std::optional<quint32> ipv4(const QJsonValue &s) {
    if (!s.isString()) return {};
    const auto octets=s.toString().split('.');
    if (octets.size()!=4) return {};
    quint32 addr=0;
    for (const auto &octet: octets) {
        if (octet.isEmpty() || octet.size()>3 || (octet.size()>1 && octet.startsWith('0'))) return {};
        for(const auto ch:octet) if(ch<'0'||ch>'9') return {};
        const auto n=octet.toInt(); if(n>255) return {};
        addr=(addr<<8)|quint32(n);
    }
    return addr;
}
bool unicast(quint32 addr) {const auto first=addr>>24; return first!=0 && first!=127 && first<224;}
bool ethernet(const QJsonObject &e) {
    if(e["mode"]==QJsonValue("dhcp")) return exact(e,{"mode"});
    if(e["mode"]!=QJsonValue("static")||!exact(e,{"mode","address","mask","gateway"}))return false;
    const auto ip=ipv4(e["address"]), mask=ipv4(e["mask"]);
    if(!ip||!mask || !unicast(*ip) || !e["gateway"].isString())return false;
    const auto host=~*mask;
    // A conventional LAN with a contiguous mask and room for host addresses.
    if(*mask==0 || (host & (host+1))!=0 || host<3 || (*ip&host)==0 || (*ip&host)==host)return false;
    if(e["gateway"].toString().isEmpty())return true;
    const auto gw=ipv4(e["gateway"]);
    return gw && unicast(*gw) && *gw!=*ip && (*gw&*mask)==(*ip&*mask) && (*gw&host)!=0 && (*gw&host)!=host;
}
bool can(const QJsonObject &c) {
    if(!exact(c,{"bitrate","allow"}) || !in(c["bitrate"],{125000,250000,500000,1000000}) ||
       !c["allow"].isArray() || c["allow"].toArray().size()>64)return false;
    QSet<qint64> seen;
    for (const auto &v:c["allow"].toArray()) {
        const auto a=v.toObject();
        if(!exact(a,{"extended","id"})||!a["extended"].isBool()) return false;
        const bool extended=a["extended"].toBool(); const auto id=a["id"].toInteger(-1);
        if(id<0||id>(extended?0x1fffffff:0x7ff))return false;
        const auto key=id|(extended?0x20000000:0);
        if(seen.contains(key))return false;
        seen.insert(key);
    }
    return true;
}
bool serial(const QJsonObject &r) {
    const auto p=r["parity"].toString();
    return exact(r,{"baud","dataBits","parity","stopBits"}) &&
        in(r["baud"],{1200,2400,4800,9600,19200,38400,57600,115200}) &&
        in(r["dataBits"],{7,8}) && (p=="none"||p=="even"||p=="odd") && in(r["stopBits"],{1,2});
}
}

QJsonObject defaults() {
    return {{"format","firesystem.offline-project"},{"version",1},{"projectId","demo-a"},{"name","Demo A"},
            {"workflow",QJsonObject{{"format","firesystem.offline-workflow"},{"version",1},{"channel","T1"},
                {"logicalInput","cabinet.temperature"},{"comparison","atLeast"},{"thresholdC",80},
                {"alarm","level1"},{"logEvent","USER.TEMP_HIGH"}}},
            {"ethernet",QJsonObject{{"mode","dhcp"}}},
            {"can",QJsonObject{{"bitrate",250000},{"allow",QJsonArray{QJsonObject{{"extended",false},{"id",291}}}}}},
            {"rs485",QJsonObject{{"baud",9600},{"dataBits",8},{"parity","none"},{"stopBits",1}}}};
}

QString error(const QJsonObject &p) {
    static const QRegularExpression id(QStringLiteral("^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}\\z"));
    QJsonObject base=p;base.remove("rxMap");
    if(!exact(base,{"format","version","projectId","name","workflow","ethernet","can","rs485"}) ||
       p["format"]!=QJsonValue("firesystem.offline-project") || p["version"].toDouble(-1)!=1.0 ||
       !id.match(p["projectId"].toString()).hasMatch() || p["name"].toString().trimmed().isEmpty() ||
       p["name"].toString().size()>64) return QStringLiteral("离线工程格式或标识无效");
    if(!ethernet(p["ethernet"].toObject()))return QStringLiteral("以太网参数无效");
    if(!can(p["can"].toObject()))return QStringLiteral("CAN 参数或允许 ID 无效");
    if(!serial(p["rs485"].toObject()))return QStringLiteral("RS-485 参数无效");
    const auto w=p["workflow"].toObject();
    if(w["format"]==QJsonValue("firesystem.scan-graph")){
        const auto at=GraphPreview::error(w);if(!at.isEmpty())return QStringLiteral("流程图无效")+": "+at;
    }else if(!WorkflowPreview::validDraft(w))return QStringLiteral("流程草案无效");
    fsc_config c{};if(!compileBindings(p,c))return QStringLiteral("接收帧映射无效、引用不存在或 ID 被过滤");
    return {};
}

bool allowsCan(const QJsonObject &p, int id, bool extended) {
    if (!error(p).isEmpty()) return false;
    for (const auto &v:p["can"].toObject()["allow"].toArray()) {
        const auto a=v.toObject();
        if(a["extended"].toBool()==extended && a["id"].toInt()==id)return true;
    }
    return false;
}
} // namespace FireSystem::OfflineProject
