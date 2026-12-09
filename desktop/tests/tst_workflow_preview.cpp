#include <QtTest>
#include <QFile>
#include <QJsonDocument>
#include <QTemporaryDir>
#include "core/SimulationJournal.h"
#include "core/WorkflowPreview.h"

using namespace FireSystem;
namespace {
QJsonObject draft() {
    return {{"format","firesystem.offline-workflow"},{"version",1},{"channel","T1"},{"logicalInput","cab.a"},
            {"comparison","atLeast"},{"thresholdC",80},{"alarm","level1"},{"logEvent","USER.HOT"}};
}
QJsonObject sample(int t, const char *c, int v) {return {{"timeMs",t},{"channel",c},{"valueC",v}};}
QJsonArray events(const QJsonObject &res) {return res["journal"].toObject()["records"].toArray();}
int count(const QJsonArray &events, const QString &code) {
    int n=0; for (const auto &row: events) if(row.toObject()["event"].toString()==code) ++n; return n;
}
}
class TestWorkflowPreview : public QObject {
    Q_OBJECT
private slots:
    void mappingEdgesAndAudit();
    void equalThresholdAndCustomCode();
    void roundTripJournal();
    void limitsAndInvalidInputs();
    void rejectInvalidDraft_data();
    void rejectInvalidDraft();
};

void TestWorkflowPreview::mappingEdgesAndAudit() {
    auto d=draft(); d["channel"]="T2";
    const auto r=WorkflowPreview::replay(d,{sample(0,"T1",81),sample(1,"T2",79),sample(2,"T2",80),
        sample(3,"T2",95),sample(4,"T1",23),sample(5,"T2",94),sample(6,"T2",50),sample(7,"T2",83)});
    QVERIFY(r["ok"].toBool()); const auto rows=events(r);
    QCOMPARE(count(rows,"PREVIEW_STARTED"),1); QCOMPARE(count(rows,"INPUT_SAMPLED"),8);
    QCOMPARE(count(rows,"ALARM_LEVEL1"),2); QCOMPARE(count(rows,"USER.HOT"),2);
    QList<int> times;
    for (const auto &x: rows) {const auto o=x.toObject(); if(o["event"].toString()!="ALARM_LEVEL1")continue;
        times.append(o["timeMs"].toInt()); QCOMPARE(o["fields"].toObject()["logicalInput"].toString(),"cab.a");
        QCOMPARE(o["fields"].toObject()["channel"].toString(),"T2");}
    QCOMPARE(times,(QList<int>{2,7}));
    d["logEvent"]="";
    const auto noCustom=events(WorkflowPreview::replay(d,{sample(0,"T2",80)}));
    QCOMPARE(noCustom.size(),3); QCOMPARE(count(noCustom,"ALARM_LEVEL1"),1);
}
void TestWorkflowPreview::equalThresholdAndCustomCode() {
    auto d=draft(); d["thresholdC"]=90; d["logEvent"]="USER.CABINET_A";
    const auto below=events(WorkflowPreview::replay(d,{sample(0,"T1",89),sample(1,"T2",120)}));
    QCOMPARE(count(below,"ALARM_LEVEL1"),0);
    const auto hit=events(WorkflowPreview::replay(d,{sample(0,"T1",90)}));
    QCOMPARE(count(hit,"ALARM_LEVEL1"),1); QCOMPARE(count(hit,"USER.CABINET_A"),1);
}
void TestWorkflowPreview::roundTripJournal() {
    QTemporaryDir dir; QVERIFY(dir.isValid()); auto r=WorkflowPreview::replay(draft(),{sample(0,"T1",80)});
    const auto path=dir.filePath("run.json"); QFile f(path); QVERIFY(f.open(QIODevice::WriteOnly));
    const auto bytes=QJsonDocument(r["journal"].toObject()).toJson(); QCOMPARE(f.write(bytes),bytes.size()); f.close();
    const auto read=SimulationJournal::read(path); QVERIFY(read["ok"].toBool());
    const auto rows=read["records"].toList(); QCOMPARE(rows.size(),4);
    const auto fields=rows.last().toMap()["fields"].toMap();
    QCOMPARE(fields["valueC"].toInt(),80); QCOMPARE(fields["thresholdC"].toInt(),80);
    QCOMPARE(fields["logicalInput"].toString(),"cab.a"); QVERIFY(fields["mapped"].toBool());
}
void TestWorkflowPreview::limitsAndInvalidInputs() {
    QJsonArray rows; for(int i=0;i<80;++i) rows.append(sample(i,"T1",i%2 ? 79:80));
    QVERIFY(WorkflowPreview::replay(draft(),rows)["ok"].toBool());
    rows.append(sample(80,"T1",80)); QVERIFY(!WorkflowPreview::replay(draft(),rows)["ok"].toBool());
    for(const auto &samples: QList<QJsonArray>{{sample(2,"T1",80),sample(1,"T1",80)},{sample(0,"T3",80)},
            {sample(-1,"T1",80)},{sample(0,"T1",-101)},{sample(0,"T1",251)},{QJsonValue(true)}}) {
        const auto r=WorkflowPreview::replay(draft(),samples); QVERIFY(!r["ok"].toBool()); QVERIFY(!r.contains("journal"));
    }
}
void TestWorkflowPreview::rejectInvalidDraft_data() {
    QTest::addColumn<QString>("key"); QTest::addColumn<QJsonValue>("value");
    QTest::newRow("wire-format") << QString("format") << QJsonValue("device");
    QTest::newRow("unsupported-version") << QString("version") << QJsonValue(2);
    QTest::newRow("channel") << QString("channel") << QJsonValue("REAL.DI1");
    QTest::newRow("empty-tag") << QString("logicalInput") << QJsonValue("");
    QTest::newRow("bad-tag") << QString("logicalInput") << QJsonValue("bad tag");
    QTest::newRow("threshold-type") << QString("thresholdC") << QJsonValue("80");
    QTest::newRow("threshold-fraction") << QString("thresholdC") << QJsonValue(79.5);
    QTest::newRow("non-whitelisted-action") << QString("alarm") << QJsonValue("send");
    QTest::newRow("operator") << QString("comparison") << QJsonValue("script");
    QTest::newRow("reserved-log") << QString("logEvent") << QJsonValue("ALARM_LEVEL1");
    QTest::newRow("invalid-id") << QString("logEvent") << QJsonValue("USER.");
    QTest::newRow("unknown-property") << QString("extra") << QJsonValue(true);
}
void TestWorkflowPreview::rejectInvalidDraft() {
    QFETCH(QString,key); QFETCH(QJsonValue,value); auto d=draft(); d[key]=value;
    QVERIFY(!WorkflowPreview::validDraft(d)); const auto result=WorkflowPreview::replay(d,{});
    QVERIFY(!result["ok"].toBool()); QVERIFY(!result.contains("journal"));
}
QTEST_APPLESS_MAIN(TestWorkflowPreview)
#include "tst_workflow_preview.moc"
