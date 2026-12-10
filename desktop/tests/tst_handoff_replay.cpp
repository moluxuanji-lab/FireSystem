#include "core/HandoffReplay.h"
#include "core/HandoffReview.h"
#include "core/OfflineProject.h"
#include "core/ProjectHandoff.h"
#include "core/ScenarioBook.h"
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject project(bool delayed = false)
{
    auto p=OfflineProject::defaults();
    p["projectId"]=delayed?"pilot-lab-next":"pilot-lab";
    p["name"]=delayed?"Advisory panel next":"Advisory panel";
    auto g=QJsonDocument::fromJson(R"json({
      "format":"firesystem.scan-graph","version":1,"scanMs":100,
      "inputs":[{"id":"request","physical":"DI3","kind":"digital","ttlMs":900},
                {"id":"unused","physical":"DI4","kind":"digital","ttlMs":900}],
      "outputs":[{"id":"indicator","physical":"DO1","maxPulseMs":400}],
      "flags":[],
      "nodes":[{"id":"requested","op":"eq","input":"request","value":1},
               {"id":"steady","op":"held","a":"requested","ms":200}],
      "actions":[{"id":"show","op":"log","when":"requested","code":"USER.PANEL","text":"Ready"}]
    })json").object();
    if(delayed) {
        auto actions=g["actions"].toArray(); auto action=actions[0].toObject();
        action["when"]="steady";actions[0]=action;g["actions"]=actions;
    }
    p["workflow"]=g;
    return p;
}
QJsonObject scenario()
{
    return QJsonDocument::fromJson(R"json({
      "id":"case-1","name":"Panel request","endMs":500,
      "samples":[{"timeMs":100,"input":"request","physical":"DI3","value":1}],
      "expectations":[{"kind":"occurs","subject":"show","code":"USER.PANEL","fromMs":85,"toMs":310},
                      {"kind":"output","subject":"indicator","on":false}]
    })json").object();
}
QJsonObject book(const QJsonObject &p,const QJsonObject &one={})
{
    auto b=ScenarioBook::blank(p["projectId"].toString());
    if(!one.isEmpty()) b["cases"]=QJsonArray{one};
    return b;
}
ProjectHandoff::Bundle verified(const QJsonObject &p,const QJsonObject &one={})
{
    return ProjectHandoff::decode(QJsonDocument(ProjectHandoff::encode(p,book(p,one))).toJson(QJsonDocument::Compact));
}
QByteArray read(const QString &path)
{
    QFile file(path);
    return file.open(QIODevice::ReadOnly)?file.readAll():QByteArray();
}
QJsonObject first(const QJsonObject &r){return r["assertions"].toArray().first().toObject();}
}

class HandoffReplayTest : public QObject {
    Q_OBJECT
private slots:
    void sameInputDifferentObservation()
    {
        const auto p=project(), next=project(true), c=scenario();
        auto differentRightDefinition=c;
        auto checks=c["expectations"].toArray();auto w=checks[0].toObject();
        w["fromMs"]=300;w["toMs"]=300; checks[0]=w;
        differentRightDefinition["expectations"]=checks;
        const auto l=verified(p,c),r=verified(next,differentRightDefinition), empty=verified(next);
        QVERIFY2(l.error.isEmpty(),qPrintable(l.error));
        QVERIFY2(r.error.isEmpty(),qPrintable(r.error));
        QVERIFY2(empty.error.isEmpty(),qPrintable(empty.error));
        const auto a=HandoffReplay::run(l,r,"case-1"), b=HandoffReplay::run(l,empty,"case-1");
        QCOMPARE(a["status"],"different");QCOMPARE(b["status"],"different");
        QCOMPARE(a["caseSha256"],ScenarioBook::digest(c));
        QCOMPARE(a["assertions"],b["assertions"]);
        QCOMPARE(a["left"].toObject()["status"],"pass");
        QCOMPARE(a["right"].toObject()["status"],"pass");
        QCOMPARE(a["right"].toObject()["caseSha256"],a["caseSha256"]);
        QCOMPARE(first(a)["left"].toObject()["timeMs"],100);
        QCOMPARE(first(a)["right"].toObject()["timeMs"],300);
        QCOMPARE(HandoffReplay::run(l,l,"case-1")["status"],"same");
        QCOMPARE(HandoffReplay::run(l,r,"case-2")["status"],"unavailable");
    }
    void exactStimulusAndMissingChecks()
    {
        const auto p=project(), c=scenario(); const auto l=verified(p,c);
        auto next=project(true), graph=next["workflow"].toObject();
        graph["scanMs"]=250;next["workflow"]=graph;
        auto candidate=verified(next);
        QVERIFY2(candidate.error.isEmpty(),qPrintable(candidate.error));
        auto report=HandoffReplay::run(l,candidate,"case-1");
        QCOMPARE(report["status"],"incompatible");
        QCOMPARE(report["left"].toObject()["status"],"pass");
        QCOMPARE(report["right"].toObject()["location"],"samples[0]");
        graph["scanMs"]=50;
        auto in=graph["inputs"].toArray();auto wild=in[1].toObject();wild["physical"]="DI5";in[1]=wild;
        graph["inputs"]=in; next["workflow"]=graph;
        candidate=verified(next);QVERIFY2(candidate.error.isEmpty(),qPrintable(candidate.error));
        QCOMPARE(HandoffReplay::run(l,candidate,"case-1")["status"],"different");
        auto moved=in[0].toObject();moved["physical"]="DI8";in[0]=moved;
        graph["inputs"]=in;next["workflow"]=graph;candidate=verified(next);
        QVERIFY2(candidate.error.isEmpty(),qPrintable(candidate.error));
        report=HandoffReplay::run(l,candidate,"case-1");
        QCOMPARE(report["status"],"incompatible");
        QVERIFY(report["right"].toObject()["reason"].toString().contains("DI3"));

        auto failingCase=c;
        auto checks=c["expectations"].toArray(); auto output=checks[1].toObject();
        output["on"]=true;checks[1]=output; failingCase["expectations"]=checks;
        graph["inputs"]=p["workflow"].toObject()["inputs"];
        auto acts=graph["actions"].toArray();auto renamed=acts[0].toObject();renamed["id"]="other";
        acts[0]=renamed;graph["actions"]=acts;
        auto outputs=graph["outputs"].toArray(); auto led=outputs[0].toObject();led["physical"]="DO2";outputs[0]=led;
        graph["outputs"]=outputs; next["workflow"]=graph;candidate=verified(next);
        QVERIFY2(candidate.error.isEmpty(),qPrintable(candidate.error));
        report=HandoffReplay::run(verified(p,failingCase),candidate,"case-1");
        QCOMPARE(report["status"],"unknown");
        QCOMPARE(report["right"].toObject()["status"],"fail");
        QCOMPARE(report["right"].toObject()["first"],1);
        QCOMPARE(first(report)["right"].toObject()["status"],"unknown");
        const auto out=report["assertions"].toArray().last().toObject();
        QCOMPARE(out["right"].toObject()["status"],"fail");
        QCOMPARE(out["leftPhysical"],"DO1");QCOMPARE(out["rightPhysical"],"DO2");
    }
    void truncatedPairPreservesCounterexample()
    {
        auto p=project(), graph=p["workflow"].toObject();
        QJsonArray actions;
        for(int i=0;i<8;++i)
            actions.append(QJsonObject{{"id",QString("log%1").arg(i)},{"op","log"},{"when","requested"},
                                      {"code","USER.DENSE"},{"text","Local sample"}});
        graph["actions"]=actions;p["workflow"]=graph;
        auto c=scenario();c["endMs"]=7900;
        QJsonArray samples;
        for(int i=0;i<80;++i)
            samples.append(QJsonObject{{"timeMs",i*100},{"input","request"},{"physical","DI3"},{"value",i%2}});
        c["samples"]=samples;
        c["expectations"]=QJsonArray{
            QJsonObject{{"kind","absent"},{"subject","log0"},{"code","USER.DENSE"},{"fromMs",60},{"toMs",995}},
            QJsonObject{{"kind","occurs"},{"subject","log7"},{"code","USER.DENSE"},{"fromMs",7850},{"toMs",7900}}};
        const auto l=verified(p,c),r=verified(p);
        QVERIFY2(l.error.isEmpty(),qPrintable(l.error));QVERIFY2(r.error.isEmpty(),qPrintable(r.error));
        const auto both=HandoffReplay::run(l,r,"case-1");
        QCOMPARE(both["status"],"unknown");
        const auto left=both["left"].toObject();
        QCOMPARE(left["status"],"fail");
        QVERIFY(left["executionComplete"].toBool());
        QVERIFY(!left["evidenceComplete"].toBool());
        QVERIFY(left["omittedRecords"].toInt()>0);
        QCOMPARE(first(both)["left"].toObject()["timeMs"],100);
        QCOMPARE(both["assertions"].toArray().last().toObject()["change"],"unknown");
    }
    void snapshotsExpireAndNeverWrite()
    {
        QTemporaryDir dir;QVERIFY(dir.isValid());
        const auto p=project(),next=project(true),c=scenario();
        const auto lp=dir.filePath("left.fshandoff"),rp=dir.filePath("right.fshandoff");
        QVERIFY(ProjectHandoff::write(lp,ProjectHandoff::encode(p,book(p,c))).isEmpty());
        QVERIFY(ProjectHandoff::write(rp,ProjectHandoff::encode(next,book(next))).isEmpty());
        const auto beforeLeft=read(lp),beforeRight=read(rp);
        HandoffReview state;
        state.choose(0,QUrl::fromLocalFile(lp));state.choose(1,QUrl::fromLocalFile(rp));
        QVERIFY(!state.state()["canReplay"].toBool());
        state.selectReplayCase("case-1");QVERIFY(state.state()["canReplay"].toBool());
        state.replay();QCOMPARE(state.state()["replay"].toMap()["status"],"different");
        QCOMPARE(read(lp),beforeLeft);QCOMPARE(read(rp),beforeRight);
        state.selectReplayCase("case-2");
        QVERIFY(state.state()["replay"].toMap().isEmpty());QVERIFY(!state.state()["canReplay"].toBool());
        state.selectReplayCase("case-1");state.replay();
        QVERIFY(ProjectHandoff::write(rp,ProjectHandoff::encode(p,book(p,c))).isEmpty());
        state.replay(); // Even before the filesystem event is delivered.
        QVERIFY(state.state()["replay"].toMap().isEmpty());QVERIFY(!state.state()["canReplay"].toBool());
        state.choose(1,QUrl::fromLocalFile(rp));state.replay();
        QCOMPARE(state.state()["replay"].toMap()["status"],"same");
        state.clear(1,true);QVERIFY(state.state()["replay"].toMap().isEmpty());
        QCOMPARE(read(lp),beforeLeft);
    }
};
QTEST_GUILESS_MAIN(HandoffReplayTest)
#include "tst_handoff_replay.moc"
