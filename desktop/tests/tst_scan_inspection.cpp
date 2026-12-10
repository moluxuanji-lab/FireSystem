#include <QtTest>
#include <QJsonDocument>
#include "core/GraphPreview.h"
using namespace FireSystem;
namespace {
QJsonObject graph() {
    return {{"format","firesystem.scan-graph"},{"version",1},{"scanMs",100},
        {"inputs",QJsonArray{QJsonObject{{"id","sensor"},{"physical","AI7"},{"kind","analog"},{"ttlMs",500}}}},
        {"outputs",QJsonArray{QJsonObject{{"id","indicator"},{"physical","DO2"},{"maxPulseMs",400}}}},
        {"flags",QJsonArray{}},{"nodes",QJsonArray{QJsonObject{{"id","high"},{"op","ge"},{"input","sensor"},{"value",80}},
                QJsonObject{{"id","confirmed"},{"op","held"},{"a","high"},{"ms",200}}}},
        {"actions",QJsonArray{QJsonObject{{"id","alarm"},{"when","confirmed"},{"op","alarm"},{"code","LEVEL1"}},
                QJsonObject{{"id","pulse"},{"when","confirmed"},{"op","pulse"},{"output","indicator"},{"ms",400}},
                QJsonObject{{"id","custom"},{"when","confirmed"},{"op","log"},{"code","USER.CONFIRMED"}}}}};
}
QJsonObject c(int time,const QJsonValue &v){return {{"timeMs",time},{"physical","AI7"},{"value",v}};}
QList<int> times(const QJsonObject &r,const QString &code){
    QList<int> out; for(auto x:r["journal"].toObject()["records"].toArray()) {
        auto rec=x.toObject();if(rec["event"].toString()==code)out<<rec["timeMs"].toInt();
    }return out;
}
}
class TestScanInspection:public QObject {
    Q_OBJECT
private slots:
    void inspectRealScanStateAndQuality();
    void inspectRejectedAndUnreachedScans();
    void inspectEventsBeyondJournalPrefix();
};

namespace {
QJsonObject named(const QJsonObject &snapshot,const char *group,const char *id)
{
    for(const auto &v:snapshot[group].toArray()){
        const auto row=v.toObject();
        if(row["id"]==id)return row;
    }
    return {};
}
QJsonObject inspectionGraph()
{
    auto g=graph();
    auto ins=g["inputs"].toArray();auto sensor=ins[0].toObject();sensor["ttlMs"]=200;ins[0]=sensor;
    ins.append(QJsonObject{{"id","spare"},{"physical","AI4"},{"kind","analog"},{"ttlMs",200}});
    ins.append(QJsonObject{{"id","toggle"},{"physical","DI3"},{"kind","digital"},{"ttlMs",200}});
    g["inputs"]=ins;
    g["flags"]=QJsonArray{QJsonObject{{"id","saved"},{"initial",false}}};
    auto nodes=g["nodes"].toArray();
    nodes.append(QJsonObject{{"id","beforeWrite"},{"op","flag"},{"ref","saved"}});
    nodes.append(QJsonObject{{"id","sampleValid"},{"op","valid"},{"input","sensor"}});
    nodes.append(QJsonObject{{"id","clash"},{"op","eq"},{"input","toggle"},{"value",1}});
    g["nodes"]=nodes;
    auto actions=g["actions"].toArray();auto draw=actions[1].toObject();draw["ms"]=200;actions[1]=draw;
    actions.append(QJsonObject{{"id","remember"},{"op","set"},{"when","confirmed"},{"flag","saved"}});
    g["actions"]=actions;
    return g;
}
}

void TestScanInspection::inspectRealScanStateAndQuality()
{
    const auto g=inspectionGraph();
    const QJsonArray data{c(0,0),c(100,80),c(300,81),c(600,QJsonValue::Null),c(700,85),c(800,85)};
    const auto start=GraphPreview::inspectScan(g,data,900,0);
    QCOMPARE(named(start,"inputs","sensor")["value"].toInt(-1),0);
    QCOMPARE(named(start,"inputs","sensor")["quality"].toString(),"fresh");
    const auto never=named(start,"inputs","spare");
    QCOMPARE(never["quality"].toString(),"never");
    QVERIFY(!never.contains("value"));
    QVERIFY(never["sampledAtMs"].isNull());

    const auto waiting=GraphPreview::inspectScan(g,data,900,200);
    const auto h=named(waiting,"conditions","confirmed");
    QCOMPARE(h["state"].toString(),"false");
    QCOMPARE(h["hold"].toObject()["active"].toBool(),true);
    QCOMPARE(h["hold"].toObject()["sinceMs"].toInt(),100);
    QCOMPARE(h["hold"].toObject()["elapsedMs"].toInt(),100);
    QCOMPARE(h["hold"].toObject()["requiredMs"].toInt(),200);
    QVERIFY(waiting["events"].toArray().isEmpty());

    const auto exact=GraphPreview::inspectScan(g,data,900,300);
    QCOMPARE(exact["status"].toString(),"observed");
    QCOMPARE(named(exact,"inputs","sensor")["value"].toInt(),81); // same-tick refresh beats expiry
    QCOMPARE(named(exact,"conditions","confirmed")["state"].toString(),"true");
    QCOMPARE(named(exact,"conditions","beforeWrite")["state"].toString(),"false");
    QCOMPARE(named(exact,"flags","saved")["value"].toBool(),true);
    QCOMPARE(named(exact,"outputs","indicator")["on"].toBool(),true);
    QCOMPARE(exact["events"].toArray().size(),4);
    for(const auto &v:exact["events"].toArray())QCOMPARE(v.toObject()["timeMs"].toInt(),300);

    const auto past=GraphPreview::inspectScan(g,data,900,500);
    const auto input=named(past,"inputs","sensor");
    QCOMPARE(input["quality"].toString(),"expired");
    QVERIFY(!input.contains("value"));
    QCOMPARE(named(past,"conditions","high")["state"].toString(),"unknown");
    QCOMPARE(named(past,"conditions","sampleValid")["state"].toString(),"false");
    QCOMPARE(named(past,"conditions","confirmed")["hold"].toObject()["active"].toBool(),false);
    QCOMPARE(named(past,"outputs","indicator")["on"].toBool(),false);
    QCOMPARE(past["events"].toArray()[0].toObject()["event"].toString(),"PULSE_FINISHED");
    QCOMPARE(named(GraphPreview::inspectScan(g,data,900,600),"inputs","sensor")["quality"].toString(),"offline");
    QCOMPARE(named(GraphPreview::inspectScan(g,data,900,700),"conditions","confirmed")["hold"].toObject()["elapsedMs"].toInt(-1),0);

    for(int time:{-1,1,901,1000}){
        const auto invalid=GraphPreview::inspectScan(g,data,900,time);
        QVERIFY(!invalid["ok"].toBool());QCOMPARE(invalid["location"].toString(),"timeMs");
        QVERIFY(!invalid.contains("inputs"));
    }
}

void TestScanInspection::inspectRejectedAndUnreachedScans()
{
    auto g=inspectionGraph();auto actions=g["actions"].toArray();
    actions.append(QJsonObject{{"id","attempted"},{"op","log"},{"when","clash"},{"code","USER.ATTEMPT"}});
    actions.append(QJsonObject{{"id","setConflicting"},{"op","set"},{"when","clash"},{"flag","saved"}});
    actions.append(QJsonObject{{"id","clearConflicting"},{"op","clear"},{"when","clash"},{"flag","saved"}});
    g["actions"]=actions;
    const QJsonArray data{c(100,80),c(300,81),QJsonObject{{"timeMs",500},{"physical","DI3"},{"value",1}}};
    const auto rejected=GraphPreview::inspectScan(g,data,700,500);
    QCOMPARE(rejected["status"].toString(),"rejected");
    QVERIFY(!rejected["conditionsAvailable"].toBool());QVERIFY(rejected["conditions"].toArray().isEmpty());
    QVERIFY(!rejected["newActionsCommitted"].toBool());
    QCOMPARE(named(rejected,"flags","saved")["value"].toBool(),true);
    QCOMPARE(named(rejected,"outputs","indicator")["on"].toBool(),false);
    QCOMPARE(rejected["events"].toArray().size(),1);
    QCOMPARE(rejected["events"].toArray()[0].toObject()["event"].toString(),"PULSE_FINISHED");
    const auto future=GraphPreview::inspectScan(g,data,700,600);
    QVERIFY(!future["ok"].toBool());QCOMPARE(future["status"].toString(),"unavailable");
    QCOMPARE(future["stopMs"].toInt(),500);
    QVERIFY(!future.contains("outputs")&&!future.contains("events"));
    QVERIFY(GraphPreview::inspectScan(g,data,700,400)["ok"].toBool());
}

void TestScanInspection::inspectEventsBeyondJournalPrefix()
{
    auto g=graph();auto actions=g["actions"].toArray();auto log=actions.last().toObject();
    for(int i=0;i<33;++i){log["id"]="extra"+QString::number(i);actions.append(log);}g["actions"]=actions;
    QJsonArray data;for(int t=0;t<10000;t+=1000){data.append(c(t,80));data.append(c(t+700,70));}
    const auto baseline=GraphPreview::replay(g,data,10000);
    QVERIFY(baseline["journal"].toObject()["omittedRecords"].toInt()>0);
    QVERIFY(!times(baseline,"USER.CONFIRMED").contains(9200));
    const auto observed=GraphPreview::inspectScan(g,data,10000,9200);
    QCOMPARE(observed["status"].toString(),"observed");QCOMPARE(observed["events"].toArray().size(),36);
    QCOMPARE(observed["events"].toArray().last().toObject()["event"].toString(),"USER.CONFIRMED");
    QVERIFY(!observed.contains("journal"));
    QCOMPARE(GraphPreview::replay(g,data,10000),baseline);
}
QTEST_APPLESS_MAIN(TestScanInspection)
#include "tst_scan_inspection.moc"
