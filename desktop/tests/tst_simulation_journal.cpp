#include <QtTest>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QTemporaryDir>

#include "core/SimulationJournal.h"

using FireSystem::SimulationJournal::read;

class TestSimulationJournal : public QObject {
    Q_OBJECT
private slots:
    void validSnapshots();
    void rejectInvalid_data();
    void rejectInvalid();
    void ioErrorsAndBounds();
};

namespace {
QJsonObject row(int ms = 10) {
    return {{"timeMs",ms},{"source","mock-A"},{"level","info"},{"event","READY"},{"detail","<b>literal</b>"}};
}
QJsonObject document(const QJsonArray &events) {
    return {{"format","firesystem.simulation-journal"},{"version",1},{"simulated",true},{"records",events}};
}
QString writeBytes(const QTemporaryDir &d, const QByteArray &bytes) {
    QFile f(d.filePath(QStringLiteral("input.simlog.json")));
    if (!f.open(QIODevice::WriteOnly) || f.write(bytes) != bytes.size()) return {};
    f.close();
    return f.fileName();
}
}

void TestSimulationJournal::validSnapshots() {
    QTemporaryDir d; QVERIFY(d.isValid());
    auto parse = [&](const QJsonArray &a) {return read(writeBytes(d,QJsonDocument(document(a)).toJson()));};
    auto empty=parse({}); QVERIFY(empty["ok"].toBool()); QVERIFY(empty["records"].toList().isEmpty());
    QJsonArray a;
    for (int i=0;i<256;++i) a.append(row(i/2)); // equal offsets preserve input order
    auto out=parse(a); QVERIFY(out["ok"].toBool());
    const auto list=out["records"].toList(); QCOMPARE(list.size(),256);
    QCOMPARE(list.first().toMap()["timeMs"].toLongLong(),0);
    QCOMPARE(list.last().toMap()["timeMs"].toLongLong(),127);
    QCOMPARE(list.first().toMap()["detail"].toString(),QStringLiteral("<b>literal</b>"));
}

void TestSimulationJournal::rejectInvalid_data() {
    QTest::addColumn<QByteArray>("bytes");
    QTest::addColumn<int>("badRow");
    auto doc=[](QJsonObject o) {return QJsonDocument(o).toJson();};
    QTest::newRow("not-json")<<QByteArray("broken")<<0;
    QTest::newRow("not-object")<<QByteArray("[]")<<0;
    for (auto key:{"format","version","simulated","records"}) {
        auto d=document({}); d.remove(key); QTest::newRow(key)<<doc(d)<<0;
    }
    auto d=document({}); d["simulated"]=false; QTest::newRow("not-simulated")<<doc(d)<<0;
    d=document({}); d["version"]=2; QTest::newRow("unknown-version")<<doc(d)<<0;
    QTest::newRow("non-object-row")<<doc(document({false}))<<1;
    QTest::newRow("out-of-order")<<doc(document({row(2),row(1)}))<<2;
    for (auto key:{"timeMs","level","source","event","detail"}) {
        auto r=row(); r.remove(key); const auto name=QByteArray("missing-")+key;
        QTest::newRow(name.constData())<<doc(document({r}))<<1;
    }
    auto r=row(); r["timeMs"]=-1; QTest::newRow("negative-time")<<doc(document({r}))<<1;
    r["timeMs"]=0.5; QTest::newRow("fractional-time")<<doc(document({r}))<<1;
    r["timeMs"]=2147483648.0; QTest::newRow("time-overflow")<<doc(document({r}))<<1;
    r=row(); r["level"]="unknown"; QTest::newRow("bad-level")<<doc(document({r}))<<1;
    r=row(); r["source"]=" "; QTest::newRow("blank-source")<<doc(document({r}))<<1;
    r=row(); r["detail"]=QString(1025,'x'); QTest::newRow("long-detail")<<doc(document({r}))<<1;
    QJsonArray tooMany; for(int i=0;i<257;++i) tooMany.append(row(i));
    QTest::newRow("too-many")<<doc(document(tooMany))<<0;
}

void TestSimulationJournal::rejectInvalid() {
    QFETCH(QByteArray,bytes); QFETCH(int,badRow);
    QTemporaryDir d; QVERIFY(d.isValid());
    const auto result=read(writeBytes(d,bytes));
    QVERIFY(!result["ok"].toBool()); QVERIFY(!result.contains("records"));
    QVERIFY(!result["error"].toString().isEmpty()); QCOMPARE(result["row"].toInt(),badRow);
}

void TestSimulationJournal::ioErrorsAndBounds() {
    QTemporaryDir d; QVERIFY(d.isValid());
    QVERIFY(!read(d.path())["ok"].toBool());
    QVERIFY(!read(d.filePath("missing"))["ok"].toBool());
    const auto valid=QJsonDocument(document({})).toJson(QJsonDocument::Compact);
    auto bytes=valid.leftJustified(256*1024,' ');
    QVERIFY(read(writeBytes(d,bytes))["ok"].toBool());
    bytes.append(' '); QVERIFY(!read(writeBytes(d,bytes))["ok"].toBool());
}
QTEST_APPLESS_MAIN(TestSimulationJournal)
#include "tst_simulation_journal.moc"
