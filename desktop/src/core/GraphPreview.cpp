#include "GraphPreview.h"
#include "image.h"
#include <QJsonDocument>
#include <QRegularExpression>
#include <QSet>
#include <QStringList>
#include <array>
#include <limits>
#include <optional>

namespace FireSystem::GraphPreview {
namespace {
struct Graph {
    fsp_program p{};
    int scanMs=0;
    QStringList ins, inputPins, outs, outputPins, flags, nodes, actions, annotations, notes;std::array<quint8,FSP_ACTIONS> capture{};
    std::array<int,FSP_INPUTS> ttl{};
    std::array<bool,FSP_INPUTS> binary{};
};
bool exact(const QJsonObject &o, std::initializer_list<const char*> keys)
{
    if(o.size()!=int(keys.size()))return false;
    for(auto k:keys)if(!o.contains(k))return false;
    return true;
}
bool ident(const QString &s) {
    static const QRegularExpression re(QStringLiteral("^[A-Za-z][A-Za-z0-9_.-]{0,39}\\z"));
    return re.match(s).hasMatch();
}
bool eventCode(const QString &s) {
    static const QRegularExpression re(QStringLiteral("^[A-Za-z][A-Za-z0-9_.-]{0,47}\\z"));return re.match(s).hasMatch();
}
bool i32(const QJsonValue &v,int lo,int hi,int *out=nullptr) {
    const auto n=v.toInteger(std::numeric_limits<qint64>::min());
    if(n<lo||n>hi)return false;
    if(out)*out=int(n);return true;
}
bool appendId(QStringList &names, const QJsonValue &v) {
    const auto s=v.toString(); if(!ident(s)||names.contains(s))return false; names<<s;return true;
}
QString parse(const QJsonObject &d,Graph &g) {
    auto bad=[](QString field,int idx=-1){return idx<0?field:field+"["+QString::number(idx)+"]";};
    if(!exact(d,{"format","version","scanMs","inputs","outputs","flags","nodes","actions"}) ||
        d["format"]!=QJsonValue("firesystem.scan-graph")||d["version"].toDouble(-1)!=1.0 ||
        !i32(d["scanMs"],1,1000,&g.scanMs))return bad("graph");
    const auto count=[&](const char* key,int max){return d[key].isArray()&&d[key].toArray().size()<=max;};
    if(!count("inputs",FSP_INPUTS)||!count("outputs",FSP_OUTPUTS)||!count("flags",FSP_FLAGS)||
        !count("nodes",FSP_NODES)||!count("actions",FSP_ACTIONS))return bad("limits");
    for(const auto &v:d["inputs"].toArray()){
        const auto a=v.toObject();const int i=g.ins.size();const QString kind=a["kind"].toString();
        if(!exact(a,{"id","physical","kind","ttlMs"})||!appendId(g.ins,a["id"])||!appendId(g.inputPins,a["physical"])||
            (kind!="analog"&&kind!="digital")||!i32(a["ttlMs"],1,FSP_MAX_DURATION_MS,&g.ttl[i]))return bad("inputs",i);
        g.binary[i]=kind=="digital";
    }
    for(const auto &v:d["outputs"].toArray()){
        const auto a=v.toObject();const int i=g.outs.size();int duration=0;
        if(!exact(a,{"id","physical","maxPulseMs"})||!appendId(g.outs,a["id"])||!appendId(g.outputPins,a["physical"])||
            g.inputPins.contains(a["physical"].toString()) || !i32(a["maxPulseMs"],1,FSP_MAX_DURATION_MS,&duration))return bad("outputs",i);
        g.p.max_pulse_ms[i]=duration;
    }
    for(const auto &v:d["flags"].toArray()){
        const auto a=v.toObject(); const int i=g.flags.size();
        if(!exact(a,{"id","initial"})||!appendId(g.flags,a["id"])||!a["initial"].isBool())return bad("flags",i);
        g.p.initial_flags[i]=a["initial"].toBool();
    }
    for(const auto &v:d["nodes"].toArray()){
        const auto a=v.toObject(); const int i=g.nodes.size(); const QString op=a["op"].toString();
        int ix=-1,iy=0,arg=0;fsp_op opcode=FSP_GE; bool ok=false;
        if(op=="ge"||op=="eq"){
            ix=g.ins.indexOf(a["input"].toString());opcode=op=="ge"?FSP_GE:FSP_EQ;
            ok=exact(a,{"id","op","input","value"})&&i32(a["value"],-1000000,1000000,&arg);
            if(ix>=0 && g.binary[ix] && (arg<0||arg>1))ok=false;
        }else if(op=="valid"||op=="flag"||op=="output"||op=="outputAge"){
            const char *key=op=="valid"?"input":"ref";
            ix=(op=="valid"?g.ins:op=="flag"?g.flags:g.outs).indexOf(a[key].toString());
            opcode=op=="valid"?FSP_VALID:op=="flag"?FSP_FLAG:op=="outputAge"?FSP_OUTPUT_AGE:FSP_OUTPUT;
            ok=op=="outputAge"?exact(a,{"id","op",key,"ms"})&&i32(a["ms"],1,FSP_MAX_DURATION_MS,&arg):exact(a,{"id","op",key});
        }else if(op=="and"||op=="or"){
            ix=g.nodes.indexOf(a["a"].toString());iy=g.nodes.indexOf(a["b"].toString());
            opcode=op=="and"?FSP_AND:FSP_OR;ok=exact(a,{"id","op","a","b"});
        }else if(op=="not"||op=="held"){
            ix=g.nodes.indexOf(a["a"].toString());opcode=op=="not"?FSP_NOT:FSP_HELD;
            ok=op=="not"?exact(a,{"id","op","a"}):(exact(a,{"id","op","a","ms"})&&i32(a["ms"],1,FSP_MAX_DURATION_MS,&arg));
        }
        if(!ok||ix<0||iy<0||!appendId(g.nodes,a["id"]))return bad("nodes",i);
        g.p.expr[i]={uint8_t(opcode),uint8_t(ix),uint8_t(iy),arg};
    }
    for(const auto &v:d["actions"].toArray()){
        const auto a=v.toObject();const int i=g.actions.size();const QString op=a["op"].toString();
        const int when=g.nodes.indexOf(a["when"].toString());
        int target=0,ms=0; fsp_action_op opcode=FSP_ALARM;bool ok=false;QString annotation;
        if(op=="alarm"||op=="log"){
            opcode=op=="alarm"?FSP_ALARM:FSP_CUSTOM_LOG;annotation=a["code"].toString();
            auto base=a;if(op=="log"){base.remove("text");base.remove("capture");}
            const QString text=a["text"].toString();
            if((a.contains("text")&&(!a["text"].isString()||text.isEmpty()||text.toUtf8().size()>FSP_SYMBOL_LEN))||
               std::any_of(text.cbegin(),text.cend(),[](QChar c){return c.unicode()<32||c.unicode()==127;}))return bad("actions.note",i);
            if(a.contains("capture")){const int in=g.ins.indexOf(a["capture"].toString());if(in<0)return bad("actions.capture",i);g.capture[i]=in+1;}
            ok=exact(base,{"id","op","when","code"})&&eventCode(annotation) &&
                (op=="log"?annotation.startsWith("USER.")&&annotation.size()>5:!annotation.startsWith("USER."));
        }else if(op=="stop"){
            opcode=FSP_STOP;target=g.outs.indexOf(a["output"].toString());ok=exact(a,{"id","op","when","output"});
        }else if(op=="pulse"){
            opcode=FSP_PULSE;target=g.outs.indexOf(a["output"].toString());
            ok=exact(a,{"id","op","when","output","ms"})&&i32(a["ms"],1,FSP_MAX_DURATION_MS,&ms);
        }else if(op=="set"||op=="clear"){
            opcode=op=="set"?FSP_FLAG_SET:FSP_FLAG_CLEAR;target=g.flags.indexOf(a["flag"].toString());
            ok=exact(a,{"id","op","when","flag"});
        }
        if(!ok||when<0||target<0||!appendId(g.actions,a["id"]))return bad("actions",i);
        g.notes<<a["text"].toString();g.annotations<<annotation;g.p.act[i]={uint8_t(opcode),uint8_t(when),uint8_t(target),uint32_t(ms)};
    }
    g.p.inputs=g.ins.size();g.p.outputs=g.outs.size();g.p.flags=g.flags.size();g.p.nodes=g.nodes.size();g.p.actions=g.actions.size();
    return fsp_valid(&g.p)?QString():bad("graph.bounds");
}
QByteArray image(const Graph &g) {
    fsp_profile p{};p.p=g.p;p.scan_ms=g.scanMs;
    for(int i=0;i<g.ins.size();++i){p.ttl[i]=g.ttl[i];p.binary[i]=g.binary[i];}
    for(int i=0;i<g.ins.size();++i)qstrncpy(p.input_pin[i],g.inputPins[i].toLatin1().constData(),FSP_SYMBOL_LEN+1);
    for(int i=0;i<g.outs.size();++i)qstrncpy(p.output_pin[i],g.outputPins[i].toLatin1().constData(),FSP_SYMBOL_LEN+1);
    for(int i=0;i<g.actions.size();++i)qstrncpy(p.annotation[i],g.annotations[i].toLatin1().constData(),FSP_SYMBOL_LEN+1);
    for(int i=0;i<g.actions.size();++i){p.capture[i]=g.capture[i];qstrncpy(p.note[i],g.notes[i].toUtf8().constData(),FSP_SYMBOL_LEN+1);}
    QByteArray bytes(FSP_IMAGE_LIMIT,0);const auto n=fsp_encode(&p,reinterpret_cast<uint8_t *>(bytes.data()),bytes.size());
    bytes.resize(n);return bytes;
}
QJsonObject err(const QString &key,const QString &at={}) {
    return {{"ok",false},{"error",key},{"location",at}};
}
} // namespace
QByteArray compileImage(const QJsonObject &graph){Graph g;return parse(graph,g).isEmpty()?image(g):QByteArray{};}
QString error(const QJsonObject &graph) {Graph g;return parse(graph,g);}

namespace {
enum class InputQuality { Never, Fresh, Offline, Expired };
const char *qualityName(InputQuality q)
{
    switch(q){
    case InputQuality::Fresh: return "fresh";
    case InputQuality::Offline: return "offline";
    case InputQuality::Expired: return "expired";
    default: return "never";
    }
}
QJsonObject observedScan(const Graph &g, const fsd_device &device, int now, bool committed,
                         const std::array<InputQuality,FSP_INPUTS> &quality, const QJsonArray &events)
{
    const auto &s = device.state;
    QJsonArray inputs, conditions, flags, outputs;
    for(int i=0;i<g.ins.size();++i){
        const auto &sample=device.samples[i];
        QJsonObject row{{"id",g.ins[i]},{"physical",g.inputPins[i]},{"valid",sample.valid},
                        {"quality",qualityName(quality[i])},{"ttlMs",g.ttl[i]}};
        row["sampledAtMs"]=quality[i]==InputQuality::Never ? QJsonValue::Null : QJsonValue(int(device.stamps[i]));
        if(sample.valid)row["value"]=int(sample.value);
        inputs.append(row);
    }
    // The engine deliberately erases speculative evaluations/holds on conflict.
    // Those erased values are not observations of the rejected scan's DAG.
    if(committed)for(int i=0;i<g.nodes.size();++i){
        const auto value=s.values[i];
        const auto &node=g.p.expr[i];
        QJsonObject row{{"id",g.nodes[i]},{"state",value<0?"unknown":value?"true":"false"}};
        if(node.op==FSP_HELD){
            const auto &hold=s.hold[i];
            QJsonObject h{{"source",g.nodes[node.a]},{"active",hold.active},{"requiredMs",int(node.argument)}};
            if(hold.active){h["sinceMs"]=int(hold.since);h["elapsedMs"]=int(uint32_t(now)-hold.since);}
            row["hold"]=h;
        }
        conditions.append(row);
    }
    for(int i=0;i<g.flags.size();++i)flags.append(QJsonObject{{"id",g.flags[i]},{"value",s.flags[i]}});
    for(int i=0;i<g.outs.size();++i){
        QJsonObject row{{"id",g.outs[i]},{"physical",g.outputPins[i]},{"on",s.outputs[i]}};
        if(s.outputs[i]){row["openedAtMs"]=int(s.opened_ms[i]);row["durationMs"]=int(s.duration_ms[i]);}
        outputs.append(row);
    }
    return {{"ok",true},{"status",committed?"observed":"rejected"},{"timeMs",now},{"scanMs",g.scanMs},
            {"conditionsAvailable",committed},{"newActionsCommitted",committed},{"inputs",inputs},
            {"conditions",conditions},{"flags",flags},{"outputs",outputs},{"events",events}};
}

QJsonObject executeReplay(const QJsonObject &draft,const QJsonArray &changes,int endMs,std::optional<int> inspectAt)
{
    Graph g;const auto loc=parse(draft,g);if(!loc.isEmpty())return err(QStringLiteral("流程图无效"),loc);
    if(endMs<0||endMs%g.scanMs||endMs/g.scanMs>10000||changes.size()>160)return err(QStringLiteral("模拟输入无效"),"scan");
    if(inspectAt&&(*inspectAt<0||*inspectAt>endMs||*inspectAt%g.scanMs))
        return err(QStringLiteral("请选择范围内、与扫描周期对齐的整毫秒时刻"),"timeMs");
    struct Change {int at, input, value;bool valid;};QList<Change> timeline;int prev=-1;QSet<int> updated;
    for(const auto &v:changes){
        const auto c=v.toObject();int t=0,n=0;const int input=g.inputPins.indexOf(c["physical"].toString());
        if(!exact(c,{"timeMs","physical","value"})||input<0||!i32(c["timeMs"],0,endMs,&t)||t<prev||t%g.scanMs)
            return err(QStringLiteral("模拟输入无效"),"changes["+QString::number(timeline.size())+"]");
        if(t!=prev)updated.clear();
        const bool valid=!c["value"].isNull();
        if(updated.contains(input)||(valid&&(!i32(c["value"],-1000000,1000000,&n)||(g.binary[input]&&(n<0||n>1)))))
            return err(QStringLiteral("模拟输入无效"),"changes["+QString::number(timeline.size())+"]");
        updated.insert(input);prev=t;timeline.append({t,input,n,valid});
    }
    fsd_device device{};fsd_init(&device);const auto bytes=image(g);
    const auto installed=fsd_install(&device,reinterpret_cast<const uint8_t *>(bytes.constData()),bytes.size());
    if(installed!=FSD_OK)return err(installed==FSD_CAPABILITY?QStringLiteral("工程超出虚拟设备能力"):QStringLiteral("流程图无效"),"image");
    const auto &s=device.state;QJsonArray records,tickEvents;int omitted=0;
    std::array<InputQuality,FSP_INPUTS> quality{};
    auto log=[&](int t,const QString &lvl,const QString &src,const QString &event,const QJsonObject &fields) {
        if(inspectAt){
            // Only native events for the requested tick, not the report journal's
            // display prefix, synthetic replay boundaries, or staged sample logs.
            if(t!=*inspectAt||src=="simulation")return;
        }else if(records.size()>=255){++omitted;return;}
        auto &out=inspectAt?tickEvents:records;
        out.append(QJsonObject{{"timeMs",t},{"level",lvl},{"source",src},{"event",event},{"fields",fields},
            {"detail",QString::fromUtf8(QJsonDocument(fields).toJson(QJsonDocument::Compact))}});
    };
    if(!inspectAt)log(0,"info","simulation","REPLAY_STARTED",{{"scanMs",g.scanMs},{"endMs",endMs}});
    int at=0;
    const int until=inspectAt.value_or(endMs);
    for(int now=0;now<=until;now+=g.scanMs){
        while(at<timeline.size()&&timeline[at].at==now){
            const auto c=timeline[at++];
            if(fsd_sample(&device,c.input,c.valid,c.value)!=FSD_OK)return err(QStringLiteral("模拟输入无效"),"sample");
            if(inspectAt)quality[c.input]=c.valid?InputQuality::Fresh:InputQuality::Offline;
            else{
                QJsonObject fields{{"input",g.ins[c.input]},{"physical",g.inputPins[c.input]},{"valid",c.valid}};
                if(c.valid)fields["value"]=c.value;
                log(now,"info","simulation","INPUT_SAMPLED",fields);
            }
        }
        fsp_events e{};uint32_t stale=0;const auto rc=fsd_advance(&device,uint32_t(now),&e,&stale);
        for(int i=0;i<g.ins.size();++i)if(stale&(UINT32_C(1)<<i)){
            if(inspectAt)quality[i]=InputQuality::Expired;
            else log(now,"warning","simulation","INPUT_STALE",{{"input",g.ins[i]},{"physical",g.inputPins[i]}});
        }
        if(inspectAt&&now!=until){
            if(rc==FSD_OK)continue;
            auto fail=err(QStringLiteral("回放此前已停止，所选拍没有执行"),"t="+QString::number(now));
            fail["status"]="unavailable";fail["stopMs"]=now;fail["timeMs"]=until;
            return fail;
        }
        for(unsigned j=0;j<e.count;++j){
            const auto hit=e.data[j];const int k=hit.index;
            if(hit.expired){log(now,"info","workflow","PULSE_FINISHED",{{"output",g.outs[k]},{"physical",g.outputPins[k]}});continue;}
            const auto a=g.p.act[k];QJsonObject fields{{"action",g.actions[k]},{"condition",g.nodes[a.when]}};
            if(a.op==FSP_CUSTOM_LOG){
                if(!g.notes[k].isEmpty())fields["text"]=g.notes[k];
                if(g.capture[k]){const int idx=g.capture[k]-1;fields["input"]=g.ins[idx];fields["physical"]=g.inputPins[idx];
                    fields["valid"]=device.samples[idx].valid;if(device.samples[idx].valid)fields["value"]=device.samples[idx].value;}
            }
            if(a.op==FSP_ALARM||a.op==FSP_CUSTOM_LOG) log(now,a.op==FSP_ALARM?"warning":"info",
                a.op==FSP_ALARM?"workflow":"user-rule",g.annotations[k],fields);
            else if(a.op==FSP_STOP){
                fields["output"]=g.outs[a.target];fields["physical"]=g.outputPins[a.target];log(now,"info","workflow","PULSE_STOPPED",fields);
            }else if(a.op==FSP_PULSE){
                fields["output"]=g.outs[a.target];fields["physical"]=g.outputPins[a.target];fields["ms"]=int(a.duration_ms);
                log(now,"info","workflow","PULSE_STARTED",fields);
            }else{
                fields["flag"]=g.flags[a.target];fields["value"]=a.op==FSP_FLAG_SET;log(now,"info","workflow","FLAG_CHANGED",fields);
            }
        }
        if(inspectAt){
            if(rc==FSD_OK)return observedScan(g,device,now,true,quality,tickEvents);
            // FSD_GRAPH is also used for other failures. A committed clock at
            // this tick is the public indication of the preserved conflict path.
            if(rc==FSD_GRAPH&&s.initialized&&s.last_ms==uint32_t(now))
                return observedScan(g,device,now,false,quality,tickEvents);
            auto fail=err(QStringLiteral("所选拍未能执行"),"t="+QString::number(now));
            fail["status"]="unavailable";fail["stopMs"]=now;fail["timeMs"]=until;
            return fail;
        }
        if(rc!=FSD_OK){
            const bool conflict=true;auto fail=err(QStringLiteral("模拟流程冲突"),"t="+QString::number(now));
            QJsonArray ended;QJsonObject safe;
            for(unsigned j=0;j<e.count;++j)if(e.data[j].expired)ended.append(g.outs[e.data[j].index]);
            for(int i=0;i<g.outs.size();++i)safe[g.outs[i]]=s.outputs[i];
            QJsonObject fields{{"newActionsCommitted",!conflict},{"omittedRecords",omitted},{"deviceConnected",false}};
            records.append(QJsonObject{{"timeMs",now},{"level","error"},{"source","simulation"},
                {"event",conflict?"SCAN_CONFLICT":"TRACE_RECORD_LIMIT"},{"fields",fields},
                {"detail",QString::fromUtf8(QJsonDocument(fields).toJson(QJsonDocument::Compact))}});
            fail["expiredOutputs"]=ended;fail["outputs"]=safe;fail["journal"]=QJsonObject{
                {"format","firesystem.simulation-journal"},{"version",1},{"simulated",true},{"outcome","failed"},
                {"partial",true},{"omittedRecords",omitted},{"records",records}};return fail;
        }
    }
    QJsonObject output,flags,nodes;
    for(int i=0;i<g.outs.size();++i)output[g.outs[i]]=s.outputs[i];
    for(int i=0;i<g.flags.size();++i)flags[g.flags[i]]=s.flags[i];
    for(int i=0;i<g.nodes.size();++i)nodes[g.nodes[i]]=s.values[i]<0?QJsonValue::Null:QJsonValue(bool(s.values[i]));
    records.append(QJsonObject{{"timeMs",endMs},{"level","info"},{"source","simulation"},{"event","REPLAY_FINISHED"},
        {"fields",QJsonObject{{"deviceConnected",false},{"omittedRecords",omitted}}},{"detail","Virtual execution complete; deviceConnected=false."}});
    return {{"ok",true},{"journal",QJsonObject{{"format","firesystem.simulation-journal"},{"version",1},{"simulated",true},{"omittedRecords",omitted},{"records",records}}},
            {"outputs",output},{"flags",flags},{"nodes",nodes}};
}
} // namespace

QJsonObject replay(const QJsonObject &graph,const QJsonArray &changes,int endMs)
{
    return executeReplay(graph,changes,endMs,std::nullopt);
}

QJsonObject inspectScan(const QJsonObject &graph,const QJsonArray &changes,int endMs,int timeMs)
{
    return executeReplay(graph,changes,endMs,timeMs);
}
} // namespace FireSystem::GraphPreview
