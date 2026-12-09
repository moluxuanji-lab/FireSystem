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
class TestGraphPreview:public QObject {
    Q_OBJECT
private slots:
    void timedReplayAndFreshness();
    void logBudgetDoesNotChangeSimulation();
    void invalidDraftCases();
    void invalidTraceAndRuntimeFailures();
};
void TestGraphPreview::timedReplayAndFreshness(){
    auto g=graph();QVERIFY(GraphPreview::error(g).isEmpty());
    const auto run=GraphPreview::replay(g,{c(0,80)},700);
    QVERIFY(run["ok"].toBool());QCOMPARE(times(run,"LEVEL1"),QList<int>{200});
    QCOMPARE(times(run,"USER.CONFIRMED"),QList<int>{200});QCOMPARE(times(run,"PULSE_STARTED"),QList<int>{200});
    QCOMPARE(times(run,"INPUT_STALE"),QList<int>{500});QCOMPARE(times(run,"PULSE_FINISHED"),QList<int>{600});
    QVERIFY(!run["outputs"].toObject()["indicator"].toBool());QVERIFY(run["nodes"].toObject()["high"].isNull());
    const auto r=GraphPreview::replay(g,{c(0,80),c(100,QJsonValue::Null),c(200,90)},500);
    QCOMPARE(times(r,"LEVEL1"),QList<int>{400});
    const auto below=GraphPreview::replay(g,{c(0,79)},200);QVERIFY(times(below,"PULSE_STARTED").isEmpty());
}
void TestGraphPreview::logBudgetDoesNotChangeSimulation(){
    auto g=graph();auto a=g["actions"].toArray();auto log=a.last().toObject();
    for(int i=0;i<32;++i){log["id"]="extra"+QString::number(i);a.append(log);}g["actions"]=a;
    QJsonArray frames;for(int t=0;t<10000;t+=1000){frames.append(c(t,80));frames.append(c(t+700,70));}
    const auto r=GraphPreview::replay(g,frames,10000);QVERIFY(r["ok"].toBool());QVERIFY(!r["outputs"].toObject()["indicator"].toBool());
    const auto j=r["journal"].toObject();QVERIFY(j["omittedRecords"].toInt()>0);QCOMPARE(j["records"].toArray().size(),256);
    QCOMPARE(j["records"].toArray().last().toObject()["event"].toString(),QString("REPLAY_FINISHED"));
}
void TestGraphPreview::invalidDraftCases() {
    auto g=graph(); auto nodes=g["nodes"].toArray();auto n=nodes[0].toObject();n["input"]="missing";nodes[0]=n;
    g["nodes"]=nodes;QVERIFY(!GraphPreview::error(g).isEmpty());
    g=graph();nodes=g["nodes"].toArray();n=nodes[1].toObject();n["a"]="confirmed";nodes[1]=n;g["nodes"]=nodes;
    QVERIFY(!GraphPreview::error(g).isEmpty());
    g=graph();auto a=g["actions"].toArray();auto act=a[1].toObject();act["ms"]=401;a[1]=act;g["actions"]=a;
    QVERIFY(!GraphPreview::error(g).isEmpty());
    g=graph();a=g["actions"].toArray();act=a[2].toObject();act["code"]="LEVEL1";a[2]=act;g["actions"]=a;
    QVERIFY(!GraphPreview::error(g).isEmpty());
    g=graph();auto pins=g["inputs"].toArray();auto pin=pins[0].toObject();pin["id"]="other";pins.append(pin);g["inputs"]=pins;
    QVERIFY(!GraphPreview::error(g).isEmpty());
}
void TestGraphPreview::invalidTraceAndRuntimeFailures(){
    auto g=graph();QVERIFY(!GraphPreview::replay(g,{c(1,25)},300)["ok"].toBool());
    QVERIFY(!GraphPreview::replay(g,{c(200,25),c(100,25)},300)["ok"].toBool());
    QVERIFY(!GraphPreview::replay(g,{c(0,0),c(0,80)},300)["ok"].toBool());
    auto change=c(0,25);change["physical"]="unmapped";QVERIFY(!GraphPreview::replay(g,{change},300)["ok"].toBool());
    auto a=g["actions"].toArray();auto act=a[1].toObject();act["id"]="conflict";a.append(act);g["actions"]=a;
    const auto conflict=GraphPreview::replay(g,{c(0,80)},300);QVERIFY(!conflict["ok"].toBool());QVERIFY(conflict["journal"].toObject()["partial"].toBool()); QCOMPARE(times(conflict,"SCAN_CONFLICT"),QList<int>{200});
    g=graph();auto input=g["inputs"].toArray()[0].toObject();input["kind"]="digital";g["inputs"]=QJsonArray{input};
    QVERIFY(!GraphPreview::error(g).isEmpty()); // thresholds for a digital input must also be digital
}
QTEST_APPLESS_MAIN(TestGraphPreview)
#include "tst_graph_preview.moc"
