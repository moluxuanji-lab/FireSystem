#pragma once
#include "link.h"
#include "WorkflowPreview.h"
#include <QJsonArray>
#include <QJsonObject>
#include <QStringList>
#include <QSet>
namespace FireSystem {
// Build only the explicitly configured, simulated byte-to-signal bindings. The
// controller revalidates the whole image; names and row indexes are never policies.
inline bool compileBindings(const QJsonObject &p,fsc_config &c){
    if(!p.contains("rxMap"))return true;
    const auto raw=p["rxMap"];if(!raw.isArray()||raw.toArray().size()>FSC_MAP)return false;
    auto w=p["workflow"].toObject();if(w["format"]!="firesystem.scan-graph")w=WorkflowPreview::asGraph(w);
    const auto inputs=w["inputs"].toArray(),allowed=p["can"].toObject()["allow"].toArray();
    QStringList ids;for(auto v:inputs)ids<<v.toObject()["id"].toString();
    static const QStringList kinds={"std","ext","rs485"},codecs={"u8","i16le","bit0","bit1","bit2","bit3","bit4","bit5","bit6","bit7"};
    QSet<int> used;
    for(auto val:raw.toArray()){
        auto r=val.toObject();
        if(r.size()!=5||!r.contains("source")||!r.contains("id")||!r.contains("offset")||!r.contains("codec")||!r.contains("input"))return false;
        const int kind=kinds.indexOf(r["source"].toString()),codec=codecs.indexOf(r["codec"].toString()),index=ids.indexOf(r["input"].toString());
        const qint64 id=r["id"].toInteger(-1),offset=r["offset"].toInteger(-1);
        if(kind<0||codec<0||index<0||used.contains(index)||offset<0||offset+(codec==1?2:1)>(kind==2?32:8)||
           id<0||id>(kind==0?2047:kind==1?0x1fffffff:247)||(kind==2&&!id)||
           ((inputs[index].toObject()["kind"]=="digital")!=(codec>=2)))return false;
        if(kind<2){bool match=false;for(auto a:allowed){auto f=a.toObject();if(f["id"].toInteger(-1)==id&&f["extended"].toBool()==(kind==1)){match=true;break;}}if(!match)return false;}
        used.insert(index);c.bindings[c.mapped++]={quint32(id),quint8(kind+1),quint8(index),quint8(offset),quint8(codec)};
    }
    return true;
}
}
