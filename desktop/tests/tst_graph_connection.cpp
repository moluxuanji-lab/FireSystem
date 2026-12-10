#include <QtTest>
#include <QJsonDocument>

#include "core/GraphConnection.h"
#include "core/GraphPreview.h"

using namespace FireSystem;

namespace {
QJsonObject graph()
{
    return QJsonDocument::fromJson(R"({"format":"firesystem.scan-graph","version":1,"scanMs":100,
      "inputs":[{"id":"duct","physical":"DI1","kind":"digital","ttlMs":1000},
                {"id":"switchA","physical":"DI2","kind":"digital","ttlMs":1000},
                {"id":"switchB","physical":"DI3","kind":"digital","ttlMs":1000}],
      "outputs":[{"id":"light","physical":"DO5","maxPulseMs":250}],"flags":[],
      "nodes":[{"id":"signal","op":"eq","input":"duct","value":1},
               {"id":"permitAlpha","op":"eq","input":"switchA","value":1},
               {"id":"permitBeta","op":"eq","input":"switchB","value":1},
               {"id":"qualified","op":"and","a":"signal","b":"permitAlpha"},
               {"id":"held","op":"held","a":"qualified","ms":200},
               {"id":"invert","op":"not","a":"permitAlpha"}],
      "actions":[{"id":"qualified","op":"log","when":"held","code":"USER.DUCT","text":"note kept","capture":"duct"},
                 {"id":"ventLamp","op":"pulse","when":"held","output":"light","ms":200}]})").object();
}

QJsonObject frame(int time, const QString &physical, int value)
{
    return {{"timeMs", time}, {"physical", physical}, {"value", value}};
}

QList<int> times(const QJsonObject &result, const QString &code)
{
    QList<int> found;
    for(const auto &record : result["journal"].toObject()["records"].toArray()) {
        const auto item = record.toObject();
        if (item["event"] == code) found.append(item["timeMs"].toInt());
    }
    return found;
}

QStringList sources(const QJsonObject &port)
{
    QStringList ids;
    for (const auto &s : port["sources"].toArray()) ids.append(s.toObject()["id"].toString());
    return ids;
}
} // namespace

class TestGraphConnection : public QObject {
    Q_OBJECT
private slots:
    void typedPortsRespectEvaluationOrder();
    void forbiddenChangesReturnNoCandidateGraph();
    void onlyTheSelectedPortChangesAndReplayUsesIt();
};

void TestGraphConnection::typedPortsRespectEvaluationOrder()
{
    const auto initial = graph();
    QVERIFY(GraphPreview::error(initial).isEmpty());
    const auto ports = GraphConnection::inspect(initial, "nodes", "qualified")["ports"].toArray();
    QCOMPARE(ports.size(), 2);
    QCOMPARE(ports[0].toObject()["field"].toString(), "a");
    QCOMPARE(ports[1].toObject()["field"].toString(), "b");
    QCOMPARE(sources(ports[0].toObject()), (QStringList{"permitAlpha", "permitBeta"}));
    QCOMPARE(sources(ports[1].toObject()), (QStringList{"signal", "permitBeta"}));
    QCOMPARE(GraphConnection::inspect(initial, "nodes", "signal")["ports"].toArray().size(), 0);
    QCOMPARE(GraphConnection::inspect(initial, "nodes", "held")["ports"].toArray().size(), 1);
    QCOMPARE(GraphConnection::inspect(initial, "nodes", "invert")["ports"].toArray().size(), 1);
    const auto action = GraphConnection::inspect(initial, "actions", "qualified")["ports"].toArray();
    QCOMPARE(action.size(), 1);
    QCOMPARE(action[0].toObject()["field"].toString(), "when");
    QVERIFY(sources(action[0].toObject()).contains("invert"));
    QVERIFY(sources(action[0].toObject()).contains("qualified")); // typed as a condition
}

void TestGraphConnection::forbiddenChangesReturnNoCandidateGraph()
{
    const auto initial = graph();
    const auto rejected = [&](const QString &group, const QString &id, const QString &field,
                              const QString &before, const QString &after, const QString &expected) {
        const auto result = GraphConnection::replace(initial, group, id, field, before, after);
        QVERIFY(!result["ok"].toBool());
        QVERIFY(!result.contains("graph"));
        QCOMPARE(result["error"].toString(), expected);
    };
    rejected("nodes", "qualified", "b", "permitAlpha", "qualified", "unavailable-source");
    rejected("nodes", "qualified", "b", "permitAlpha", "held", "unavailable-source");
    rejected("nodes", "qualified", "b", "permitAlpha", "duct", "unavailable-source");
    rejected("actions", "qualified", "when", "held", "ventLamp", "unavailable-source");
    rejected("nodes", "qualified", "b", "permitAlpha", "permitAlpha", "no-change");
    rejected("nodes", "qualified", "b", "signal", "permitBeta", "stale-source");
    rejected("nodes", "held", "b", "qualified", "permitBeta", "unsupported-port");
    rejected("nodes", "signal", "input", "duct", "switchB", "unsupported-port");
    rejected("actions", "qualified", "capture", "duct", "switchB", "unsupported-port");
    rejected("nodes", "missing", "b", "permitAlpha", "permitBeta", "unknown-target");
    rejected("inputs", "duct", "b", "permitAlpha", "permitBeta", "unknown-target");
    auto invalid = initial;
    invalid["scanMs"] = 0;
    QCOMPARE(GraphConnection::inspect(invalid, "nodes", "qualified")["error"].toString(), "invalid-graph");
}

void TestGraphConnection::onlyTheSelectedPortChangesAndReplayUsesIt()
{
    const auto original = graph();
    const auto r = GraphConnection::replace(original, "nodes", "qualified", "b", "permitAlpha", "permitBeta");
    QVERIFY(r["ok"].toBool());
    QCOMPARE(r["oldSource"].toString(), "permitAlpha");
    QCOMPARE(r["newSource"].toString(), "permitBeta");
    auto expected = original;
    auto nodes = expected["nodes"].toArray();
    auto qualified = nodes[3].toObject();
    qualified["b"] = "permitBeta";
    nodes[3] = qualified;
    expected["nodes"] = nodes;
    const auto changed = r["graph"].toObject();
    QCOMPARE(changed, expected);
    QVERIFY(!GraphPreview::compileImage(changed).isEmpty());
    QVERIFY(GraphPreview::compileImage(changed) != GraphPreview::compileImage(original));
    const QJsonArray frames{frame(0, "DI1", 1), frame(0, "DI2", 1), frame(0, "DI3", 0), frame(300, "DI3", 1)};
    const auto before = GraphPreview::replay(original, frames, 800);
    const auto after = GraphPreview::replay(changed, frames, 800);
    QVERIFY(before["ok"].toBool());
    QVERIFY(after["ok"].toBool());
    QCOMPARE(times(before, "USER.DUCT"), QList<int>{200});
    QCOMPARE(times(after, "USER.DUCT"), QList<int>{500});
    QCOMPARE(times(before, "PULSE_STARTED"), QList<int>{200});
    QCOMPARE(times(after, "PULSE_STARTED"), QList<int>{500});
    QCOMPARE(times(before, "PULSE_FINISHED"), QList<int>{400});
    QCOMPARE(times(after, "PULSE_FINISHED"), QList<int>{700});
    const auto invert = GraphConnection::replace(original, "nodes", "invert", "a", "permitAlpha", "permitBeta");
    QVERIFY(invert["ok"].toBool());
    const auto held = GraphConnection::replace(original, "nodes", "held", "a", "qualified", "permitBeta");
    QVERIFY(held["ok"].toBool());
    const auto action = GraphConnection::replace(original, "actions", "qualified", "when", "held", "invert");
    QVERIFY(action["ok"].toBool());
    const auto actionGraph = action["graph"].toObject();
    QCOMPARE(actionGraph["nodes"], original["nodes"]);
    QCOMPARE(actionGraph["actions"].toArray()[0].toObject()["when"].toString(), "invert");
    QCOMPARE(actionGraph["actions"].toArray()[0].toObject()["capture"].toString(), "duct");
}

QTEST_APPLESS_MAIN(TestGraphConnection)
#include "tst_graph_connection.moc"
