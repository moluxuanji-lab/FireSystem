#include "core/ScenarioBook.h"
#include "core/GraphPreview.h"
#include "core/OfflineProject.h"
#include "core/ProjectImage.h"

#include <QFile>
#include <QJsonArray>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject sample(int at, const char *id, const char *pin, QJsonValue value)
{
    return {{"timeMs", at}, {"input", id}, {"physical", pin}, {"value", value}};
}

QJsonObject expectsEvent(const char *kind, const char *id, const char *code, int from, int to)
{
    return {{"kind", kind}, {"subject", id}, {"code", code}, {"fromMs", from}, {"toMs", to}};
}

QJsonObject endOutput(bool on)
{
    return {{"kind", "output"}, {"subject", "lamp"}, {"on", on}};
}

QJsonObject scenario(QJsonArray samples, QJsonArray expectations, int end = 600)
{
    return {{"id", "case-1"}, {"name", "Cold-room check"}, {"endMs", end}, {"samples", samples}, {"expectations", expectations}};
}

QJsonObject graph(bool noisy = false, bool conflicting = false)
{
    QJsonArray actions{
        QJsonObject{{"id", "ready"}, {"op", "alarm"}, {"when", "ok"}, {"code", "READY"}},
        QJsonObject{{"id", "indicator"}, {"op", "pulse"}, {"when", "ok"}, {"output", "lamp"}, {"ms", 200}},
        QJsonObject{{"id", "alternate"}, {"op", "alarm"}, {"when", "alternateSignal"}, {"code", "READY"}}
    };
    if (noisy) {
        actions.append(QJsonObject{{"id", "pulseLog"}, {"op", "log"}, {"when", "ok"}, {"code", "USER.CHECK"}});
        actions.append(QJsonObject{{"id", "pulseLogOther"}, {"op", "log"}, {"when", "ok"}, {"code", "USER.CHECK"}});
    }
    if (conflicting) actions.append(QJsonObject{{"id", "extraPulse"}, {"op", "pulse"}, {"when", "alternateSignal"},
                                              {"output", "lamp"}, {"ms", 300}});
    return {{"format", "firesystem.scan-graph"}, {"version", 1}, {"scanMs", 100},
        {"inputs", QJsonArray{QJsonObject{{"id", "limit"}, {"physical", "DI2"}, {"kind", "digital"}, {"ttlMs", 1500}},
                              QJsonObject{{"id", "bypass"}, {"physical", "DI4"}, {"kind", "digital"}, {"ttlMs", 1500}}}},
        {"outputs", QJsonArray{QJsonObject{{"id", "lamp"}, {"physical", "DO7"}, {"maxPulseMs", 300}}}},
        {"flags", QJsonArray{}},
        {"nodes", QJsonArray{QJsonObject{{"id", "ok"}, {"op", "eq"}, {"input", "limit"}, {"value", 1}},
                             QJsonObject{{"id", "alternateSignal"}, {"op", "eq"}, {"input", "bypass"}, {"value", 1}}}},
        {"actions", actions}};
}

QJsonObject project(const QJsonObject &workflow = graph())
{
    auto p = OfflineProject::defaults();
    p["projectId"] = QStringLiteral("3-quiet-lab");
    p["workflow"] = workflow;
    return p;
}
}

class TestScenarioBook : public QObject
{
    Q_OBJECT

private slots:
    void independentOraclesAndImage()
    {
        const auto g = graph();
        const auto p = project();
        const auto bytes = compileSimulationProject(p);
        QVERIFY(!bytes.isEmpty());
        const QJsonArray data{sample(200,"bypass","DI4",1), sample(400,"limit","DI2",1)};
        const auto ok = ScenarioBook::evaluate(p, g, scenario(data, {expectsEvent("occurs","ready","READY",400,400),
            expectsEvent("absent","alternate","READY",300,600), endOutput(false)}));
        QCOMPARE(ok["status"].toString(), "pass");
        QCOMPARE(ok["checks"].toArray().at(0).toObject()["timeMs"].toInt(), 400);
        QCOMPARE(ok["observedThroughMs"].toInt(), 600);
        QCOMPARE(ok["first"].toInt(), -1);

        const auto bad = ScenarioBook::evaluate(p, g, scenario(data, {
            expectsEvent("occurs","no-source","READY",0,400), expectsEvent("occurs","ready","READY",0,399),
            expectsEvent("absent","alternate","READY",200,200), endOutput(true)}));
        QCOMPARE(bad["status"].toString(), "fail");
        QCOMPARE(bad["checks"].toArray().at(0).toObject()["status"].toString(), "unknown");
        QCOMPARE(bad["first"].toInt(), 1);
        QCOMPARE(bad["checks"].toArray().at(1).toObject()["timeMs"].toInt(), 400);
        QCOMPARE(bad["checks"].toArray().at(2).toObject()["timeMs"].toInt(), 200);

        const auto stillLit = ScenarioBook::evaluate(p, g, scenario(data,{endOutput(true)},500));
        QCOMPARE(stillLit["status"].toString(), "pass");
        QCOMPARE(compileSimulationProject(p), bytes);
        QVERIFY(ok["caseSha256"] != bad["caseSha256"]);
        QCOMPARE(ok["graphSha256"], bad["graphSha256"]);
    }

    void inspectionDoesNotGradeOrRebind()
    {
        const auto g=graph();
        const auto p=project();
        const auto c=scenario({sample(200,"bypass","DI4",1),sample(400,"limit","DI2",1)},
                              {expectsEvent("occurs","ready","READY",400,400),endOutput(false)});
        auto before=ScenarioBook::evaluate(p,g,c);before.remove("utc");
        const auto actual=ScenarioBook::inspectScan(p,g,c,400);
        QVERIFY(actual["ok"].toBool());QCOMPARE(actual["caseSha256"],before["caseSha256"]);
        QCOMPARE(actual["projectSha256"],before["projectSha256"]);
        QCOMPARE(actual["graphSha256"],before["graphSha256"]);
        QCOMPARE(actual["events"].toArray().size(),2);
        QVERIFY(!actual.contains("checks"));
        auto after=ScenarioBook::evaluate(p,g,c);after.remove("utc");
        QCOMPARE(after,before);
        const auto invalid=ScenarioBook::inspectScan(p,g,scenario({sample(0,"limit","DI1",1)},{}),0);
        QVERIFY(!invalid["ok"].toBool());QCOMPARE(invalid["location"].toString(),"changes[0]");
        QVERIFY(!invalid.contains("conditions"));
        const auto noExpect=ScenarioBook::inspectScan(p,g,scenario({},{}),0);
        QVERIFY(noExpect["ok"].toBool()); // diagnostics is not grading
    }

    void unknownIsNeverGreen()
    {
        const auto g = graph();
        const auto p = project();
        const auto must = expectsEvent("occurs","ready","READY",0,600);
        for (const auto &bad : {scenario({},{}), scenario({sample(10,"limit","DI2",1)},{must}),
                scenario({sample(0,"limit","DI1",1)},{must}), scenario({sample(600,"limit","DI2",2)},{must}),
                scenario({sample(0,"limit","DI2",1),sample(0,"limit","DI2",0)},{must}),
                scenario({}, {expectsEvent("absent","ready","READY",500,100)}),
                scenario({}, {expectsEvent("absent","ready","READY",0,700)}),
                scenario({}, {QJsonObject{{"kind","output"},{"subject","not-mapped"},{"on",true}}})}) {
            const auto r = ScenarioBook::evaluate(p,g,bad);
            QCOMPARE(r["status"].toString(), "unknown");
        }
        const auto none = ScenarioBook::evaluate(p,g,scenario({}, {must}));
        QCOMPARE(none["status"].toString(), "fail"); // Full coverage proves a missing event.
        const auto both = ScenarioBook::evaluate(p,g,scenario({sample(0,"limit","DI2",1),sample(0,"bypass","DI4",1)},
                {expectsEvent("occurs","ready","READY",0,0),expectsEvent("occurs","alternate","READY",0,0)}));
        QCOMPARE(both["status"].toString(),"pass");
    }

    void traceTruncationAndConflict()
    {
        const auto g = graph(true);
        const auto p = project(g);
        QJsonArray data;
        for (int i=0; i<145; ++i) data.append(sample(i*100,"limit","DI2",i%2));
        data.append(sample(14600,"bypass","DI4",1));
        const auto r = ScenarioBook::evaluate(p,g,scenario(data,{expectsEvent("absent","alternate","READY",0,15000),
            expectsEvent("occurs","alternate","READY",14600,14600),expectsEvent("absent","alternate","READY",0,100),
            expectsEvent("absent","ready","READY",0,15000),endOutput(false)},15000));
        QVERIFY(r["executionComplete"].toBool());
        QVERIFY(r["omittedRecords"].toInt() > 0);
        const auto checks = r["checks"].toArray();
        QCOMPARE(checks.at(0).toObject()["status"].toString(), "unknown");
        QCOMPARE(checks.at(1).toObject()["status"].toString(), "unknown");
        QCOMPARE(checks.at(2).toObject()["status"].toString(), "pass");
        QCOMPARE(checks.at(3).toObject()["status"].toString(), "fail");
        QCOMPARE(checks.at(4).toObject()["status"].toString(), "pass");
        QCOMPARE(r["first"].toInt(), 3);
        const auto outputOnly = ScenarioBook::evaluate(p,g,scenario(data,{endOutput(false)},15000));
        QVERIFY(outputOnly["executionComplete"].toBool());
        QVERIFY(!outputOnly["evidenceComplete"].toBool());
        QCOMPARE(outputOnly["checks"].toArray().at(0).toObject()["status"].toString(), "pass");
        QCOMPARE(outputOnly["status"].toString(), "unknown");

        const auto cg = graph(false,true);
        const auto conflict = ScenarioBook::evaluate(project(cg),cg,scenario({sample(0,"limit","DI2",1),sample(0,"bypass","DI4",1)},
            {expectsEvent("absent","ready","READY",0,600),endOutput(false)}));
        QVERIFY(!conflict["executionComplete"].toBool());
        QCOMPARE(conflict["status"].toString(),"unknown");
        QCOMPARE(conflict["location"].toString(),"t=0");
    }

    void isolatedLocalPersistence()
    {
        QTemporaryDir d;
        QVERIFY(d.isValid());
        const auto p = project();
        const auto g = graph();
        const auto path = d.filePath("book.json");
        const auto id = p["projectId"].toString();
        auto book = ScenarioBook::blank(id);
        QCOMPARE(ScenarioBook::load(path,id)["document"].toObject(), book);
        const auto c = scenario({}, {endOutput(false)});
        book["cases"] = QJsonArray{c};
        book["reports"] = QJsonObject{{"case-1",ScenarioBook::evaluate(p,g,c)}};
        QCOMPARE(ScenarioBook::save(path,book,id), QString());
        QCOMPARE(ScenarioBook::load(path,id)["document"].toObject(), book);
        QVERIFY(!ScenarioBook::load(path,"elsewhere")["ok"].toBool());
        auto bad = book;
        bad["cases"] = QJsonArray{c,c};
        QVERIFY(!ScenarioBook::save(path,bad,id).isEmpty());
        QCOMPARE(ScenarioBook::load(path,id)["document"].toObject(), book); // Last valid bytes survive validation failure.
        QFile edit(path);
        QVERIFY(edit.open(QIODevice::WriteOnly | QIODevice::Truncate));
        edit.write("not JSON");
        edit.close();
        QVERIFY(!ScenarioBook::load(path,id)["ok"].toBool());
    }
};
QTEST_GUILESS_MAIN(TestScenarioBook)
#include "tst_scenario_book.moc"
