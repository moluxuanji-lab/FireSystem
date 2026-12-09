#include "ProjectImage.h"
#include "ProjectBindings.h"
#include "OfflineProject.h"
#include "GraphPreview.h"
#include "WorkflowPreview.h"
#include "link.h"
#include <QHostAddress>
namespace FireSystem {
QByteArray compileSimulationProject(const QJsonObject &p){
    if(!OfflineProject::error(p).isEmpty())return {};
    auto w=p["workflow"].toObject();if(w["format"]!="firesystem.scan-graph")w=WorkflowPreview::asGraph(w);
    const auto graph=GraphPreview::compileImage(w);if(graph.isEmpty())return {};
    const auto eth=p["ethernet"].toObject(),can=p["can"].toObject(),serial=p["rs485"].toObject();fsc_config c{};
    c.dhcp=eth["mode"]=="dhcp";auto ipv4=[&](const char *k){return QHostAddress(eth[k].toString()).toIPv4Address();};
    if(!c.dhcp){c.ip=ipv4("address");c.mask=ipv4("mask");c.gateway=ipv4("gateway");}
    c.can_rate=can["bitrate"].toInt();for(auto v:can["allow"].toArray()){
        auto f=v.toObject();c.allow[c.allowed++]=uint32_t(f["id"].toInt())|(f["extended"].toBool()?0x80000000U:0);}
    c.baud=serial["baud"].toInt();c.bits=serial["dataBits"].toInt();c.stop=serial["stopBits"].toInt();
    c.parity=serial["parity"]=="none"?0:serial["parity"]=="odd"?1:2;
    if(!compileBindings(p,c))return {};
    QByteArray pkg(FSC_LIMIT,0);pkg.resize(fsc_encode((const uint8_t*)graph.constData(),size_t(graph.size()),&c,(uint8_t*)pkg.data(),size_t(pkg.size())));return pkg;
}
}
