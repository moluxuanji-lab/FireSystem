#include "core/HandoffReview.h"
#include "core/OfflineProject.h"
#include "core/ProjectComparison.h"
#include "core/ProjectHandoff.h"
#include "core/ScenarioBook.h"
#include "core/SettingsService.h"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QSaveFile>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject fixture()
{
    auto p=OfflineProject::defaults();
    p["projectId"]="switch-room";
    p["name"]="Incident gate";
    const auto graph=QJsonDocument::fromJson(R"json({
      "format":"firesystem.scan-graph","version":1,"scanMs":100,
      "inputs":[{"id":"sense","physical":"DI3","kind":"digital","ttlMs":300},
                {"id":"ready","physical":"DI5","kind":"digital","ttlMs":300}],
      "outputs":[{"id":"led","physical":"DO1","maxPulseMs":400}],
      "flags":[{"id":"seen","initial":false}],
      "nodes":[{"id":"switchSeen","op":"eq","input":"sense","value":1},
               {"id":"bothLive","op":"valid","input":"ready"},
               {"id":"combined","op":"and","a":"switchSeen","b":"bothLive"}],
      "actions":[{"id":"leading","op":"log","when":"combined","code":"USER.OBS","text":"Old","capture":"sense"},
                 {"id":"hold","op":"pulse","when":"combined","output":"led","ms":200}]
    })json").object();
    p["workflow"]=graph;
    p["can"]=QJsonObject{{"bitrate",250000},{"allow",QJsonArray{QJsonObject{{"id",291},{"extended",false}},
                 QJsonObject{{"id",291},{"extended",true}},QJsonObject{{"id",500},{"extended",true}}}}};
    p["rxMap"]=QJsonArray{QJsonObject{{"source","std"},{"id",291},{"offset",4},{"codec","bit1"},{"input","sense"}},
        QJsonObject{{"source","rs485"},{"id",1},{"offset",7},{"codec","bit7"},{"input","ready"}}};
    return p;
}
QJsonObject book(const QJsonObject &p)
{
    auto b=ScenarioBook::blank(p["projectId"].toString());
    b["cases"]=QJsonDocument::fromJson(R"json([
      {"id":"case-1","name":"Earliest visible","endMs":500,"samples":[
        {"timeMs":100,"input":"sense","physical":"DI3","value":1},
        {"timeMs":100,"input":"ready","physical":"DI5","value":1},
        {"timeMs":400,"input":"sense","physical":"DI3","value":null}],"expectations":[
        {"kind":"occurs","subject":"leading","code":"USER.OBS","fromMs":100,"toMs":100},
        {"kind":"occurs","subject":"leading","code":"USER.OBS","fromMs":100,"toMs":200},
        {"kind":"output","subject":"led","on":false}]},
      {"id":"case-2","name":"Later state","endMs":500,"samples":[],"expectations":[
        {"kind":"occurs","subject":"leading","code":"USER.OBS","fromMs":300,"toMs":500}]}
    ])json").array();
    return b;
}
ProjectHandoff::Bundle validated(const QJsonObject &p,const QJsonObject &b)
{
    return ProjectHandoff::decode(QJsonDocument(ProjectHandoff::encode(p,b)).toJson(QJsonDocument::Compact));
}
QVariantList rows(const QVariantList &groups, const QString &group)
{
    for (const auto &value : groups) {
        const auto g=value.toMap();
        if (g["id"].toString()==group) return g["rows"].toList();
    }
    return {};
}
QVariantMap row(const QVariantList &rows,const QString &kind,const QString &area,const QString &item={})
{
    for (const auto &v : rows) {
        const auto x=v.toMap();
        if (x["kind"]==kind && x["area"]==area && (item.isEmpty() || x["item"]==item)) return x;
    }
    return {};
}
QVariantMap field(const QVariantMap &row,const QString &key)
{
    for (const auto &f : row["fields"].toList()) if (f.toMap()["key"]==key) return f.toMap();
    return {};
}
bool replace(const QString &path,const QByteArray &value)
{
    QSaveFile f(path);
    return f.open(QIODevice::WriteOnly) && f.write(value)==value.size() && f.commit();
}
QByteArray bytes(const QString &path)
{
    QFile f(path);
    return f.open(QIODevice::ReadOnly) ? f.readAll() : QByteArray();
}
QVariantMap side(const HandoffReview &r, int index) { return r.state()["sources"].toList().at(index).toMap(); }
}

class TestProjectComparison : public QObject
{
    Q_OBJECT
private slots:
    void typedFieldsAndNoSilentRenames()
    {
        auto left=fixture(), right=left;
        auto before=book(left), after=before;
        right["ethernet"]=QJsonObject{{"mode","static"},{"address","192.168.55.42"},{"mask","255.255.255.0"},{"gateway",""}};
        auto can=right["can"].toObject();can["bitrate"]=500000;
        auto allow=can["allow"].toArray();
        allow.removeLast();allow.append(QJsonObject{{"id",123},{"extended",false}});
        can["allow"]=allow;right["can"]=can;
        auto serial=right["rs485"].toObject();serial["baud"]=19200;right["rs485"]=serial;
        auto route=right["rxMap"].toArray();auto first=route[0].toObject();first["offset"]=3;route[0]=first;
        right["rxMap"]=route;
        auto graph=right["workflow"].toObject();
        graph["scanMs"]=50;
        auto nodes=graph["nodes"].toArray();
        auto replacement=nodes.at(2).toObject();replacement["id"]="eligible";nodes[2]=replacement;graph["nodes"]=nodes;
        auto acts=graph["actions"].toArray();
        for(qsizetype i=0;i<acts.size();++i){
            auto a=acts.at(i).toObject();a["when"]="eligible";if(i==0)a["text"]="Changed";acts[i]=a;
        }
        graph["actions"]=acts;right["workflow"]=graph;
        auto cases=after["cases"].toArray();
        auto next=cases.at(1).toObject();auto expect=next["expectations"].toArray().first().toObject();
        expect["toMs"]=450; next["expectations"]=QJsonArray{expect}; cases[1]=next;
        auto example=cases.at(0).toObject();auto samples=example["samples"].toArray();
        auto sample=samples.at(2).toObject();sample["value"]=0;samples[2]=sample;example["samples"]=samples;cases[0]=example;
        after["cases"]=cases;
        const auto a=validated(left,before),b=validated(right,after);
        QVERIFY2(a.error.isEmpty(),qPrintable(a.error)); QVERIFY2(b.error.isEmpty(),qPrintable(b.error));
        const auto groups=ProjectComparison::groups(a,b);
        QCOMPARE(groups.size(),6);
        QVERIFY(rows(groups,"project").isEmpty());
        const auto ethernet=row(rows(groups,"network"),"changed","ethernet");
        QCOMPARE(field(ethernet,"address")["right"],"192.168.55.42");
        QVERIFY(!field(ethernet,"gateway")["leftPresent"].toBool());
        QVERIFY(field(ethernet,"gateway")["rightPresent"].toBool());
        const auto buses=rows(groups,"buses");
        QVERIFY(!row(buses,"added","allow","S:0x7B").isEmpty());
        QVERIFY(!row(buses,"removed","allow","X:0x1F4").isEmpty());
        QCOMPARE(field(row(buses,"changed","can"),"bitrate")["right"],"500000");
        QCOMPARE(field(row(buses,"changed","rs485"),"baud")["left"],"9600");
        QCOMPARE(field(row(rows(groups,"routing"),"changed","rxMap","sense"),"offset")["right"],"3");
        const auto flow=rows(groups,"flow");
        QVERIFY(!row(flow,"removed","nodes","combined").isEmpty());
        QVERIFY(!row(flow,"added","nodes","eligible").isEmpty());
        QCOMPARE(field(row(flow,"changed","actions","leading"),"text")["right"],"Changed");
        QCOMPARE(field(row(flow,"changed","flow"),"scanMs")["left"],"100 ms");
        const auto scenarios=rows(groups,"scenario");
        const auto nul=row(scenarios,"changed","samples case-1","400 ms · sense");
        QCOMPARE(field(nul,"value")["left"],"离线");
        QCOMPARE(field(nul,"value")["right"],"0");
        const auto time=row(scenarios,"changed","expectations case-2","occurs · leading · USER.OBS");
        QCOMPARE(field(time,"toMs")["right"],"450 ms");
        const auto inverse=ProjectComparison::groups(b,a);
        QVERIFY(!row(rows(inverse,"flow"),"removed","nodes","eligible").isEmpty());
        QCOMPARE(field(row(rows(inverse,"buses"),"changed","can"),"bitrate")["left"],"500000");
    }

    void relativeOrderAndRepeatAssertions()
    {
        const auto left=fixture(), before=book(left);
        auto right=left, graph=right["workflow"].toObject();
        const auto nodes=graph["nodes"].toArray(), actions=graph["actions"].toArray();
        graph["nodes"]=QJsonArray{nodes[1], nodes[0],nodes[2]};
        graph["actions"]=QJsonArray{actions[1],actions[0]};
        right["workflow"]=graph;
        auto after=before;
        const auto cases=after["cases"].toArray();
        auto moved=cases.at(0).toObject();
        const auto samples=moved["samples"].toArray(), expected=moved["expectations"].toArray();
        moved["samples"]=QJsonArray{samples[1],samples[0],samples[2]};
        moved["expectations"]=QJsonArray{expected[1],expected[0],expected[0],expected[2]};
        after["cases"]=QJsonArray{cases[1],moved};
        const auto a=validated(left,before),b=validated(right,after);
        QVERIFY2(a.error.isEmpty(),qPrintable(a.error)); QVERIFY2(b.error.isEmpty(),qPrintable(b.error));
        const auto rs=ProjectComparison::groups(a,b);
        const auto flow=rows(rs,"flow"),scenarios=rows(rs,"scenario");
        QCOMPARE(flow.size(),2);
        QVERIFY(field(row(flow,"order","nodes"),"order")["right"].toString().startsWith("1. bothLive"));
        QVERIFY(field(row(flow,"order","actions"),"order")["left"].toString().startsWith("1. leading"));
        QVERIFY(!row(scenarios,"order","cases").isEmpty());
        QVERIFY(!row(scenarios,"order","samples case-1").isEmpty());
        QVERIFY(!row(scenarios,"order","expectations case-1").isEmpty());
        const auto repeat=row(scenarios,"added","expectations case-1","occurs · leading · USER.OBS");
        QCOMPARE(repeat["rightIndex"].toInt(),2);
        QCOMPARE(field(repeat,"toMs")["right"],"100 ms");
        // A pure insertion must not make shared rows into a reorder.
        auto insert=before, item=cases.at(0).toObject();
        item["expectations"]=QJsonArray{expected[0],expected[0],expected[1],expected[2]};
        insert["cases"]=QJsonArray{item,cases[1]};
        const auto justAdded=rows(ProjectComparison::groups(a,validated(left,insert)),"scenario");
        QCOMPARE(justAdded.size(),1);
        QCOMPARE(justAdded.first().toMap()["kind"],"added");
    }

    void freshReadsAndIsolation()
    {
        QTemporaryDir dir;
        const auto a=fixture(), data=book(a);
        auto revised=a;revised["name"]="Changed project";
        const auto left=dir.filePath("orig.fshandoff"), right=dir.filePath("test.fshandoff"), donor=dir.filePath("replacement.fshandoff");
        QVERIFY(ProjectHandoff::write(left,ProjectHandoff::encode(a,data)).isEmpty());
        QVERIFY(ProjectHandoff::write(right,ProjectHandoff::encode(revised,data)).isEmpty());
        auto other=revised;other["projectId"]="other-identity";
        QVERIFY(ProjectHandoff::write(donor,ProjectHandoff::encode(other,book(other))).isEmpty());
        const auto sourceBefore=bytes(left), candidateBefore=bytes(right);
        HandoffReview r;
        r.choose(0,QUrl::fromLocalFile(left));
        r.choose(1,QUrl::fromLocalFile(right));
        QVERIFY(r.state()["canCompare"].toBool());
        r.compare();
        QVERIFY(r.state()["compared"].toBool());
        QCOMPARE(r.state()["changeCount"].toInt(),1);
        QCOMPARE(bytes(left),sourceBefore); QCOMPARE(bytes(right),candidateBefore);
        // Atomically replace candidate with a different, complete and valid package.
        QVERIFY(replace(right,bytes(donor)));
        QTRY_COMPARE_WITH_TIMEOUT(side(r,1)["status"],QVariant("stale"),3500);
        QVERIFY(!r.state()["compared"].toBool()); QVERIFY(!r.state()["canCompare"].toBool());
        QVERIFY(r.state()["groups"].toList().isEmpty());
        r.choose(1,QUrl::fromLocalFile(right));
        r.compare(); QVERIFY(r.state()["compared"].toBool()); QVERIFY(!r.state()["sameId"].toBool());
        // Second read must detect a bad file even if no watch notification is delivered yet.
        QVERIFY(replace(right,QByteArray("{broken")));
        r.compare(); QCOMPARE(side(r,1)["status"],"stale");
        r.choose(1,QUrl::fromLocalFile(right)); QCOMPARE(side(r,1)["status"],"rejected");
        r.clear(1,true); QCOMPARE(side(r,1)["status"],"cancelled");
        r.choose(1,QUrl("file://network.invalid/share/file.fshandoff")); QCOMPARE(side(r,1)["status"],"rejected");
        r.reset(); QCOMPARE(side(r,0)["status"],"empty");
    }

    void independentOfExistingImportPreview()
    {
        QTemporaryDir d;
        auto p=fixture();
        const auto b=book(p);
        const auto file=d.filePath("source.fshandoff"), req=d.filePath("license-request.json"), license=d.filePath("license.json");
        QVERIFY(ProjectHandoff::write(file,ProjectHandoff::encode(p,b)).isEmpty());
        SettingsService s(d.path(),1000);
        QVERIFY(s.signIn("debug","lince").isEmpty());
        QVERIFY(s.exportLicenseRequestToFile(req));QVERIFY(s.importLicenseRequestForIssue(req));
        QVERIFY(s.exportIssuedLicenseToFile(license,"years",1,""));QVERIFY(s.importLicenseFromFile(license));
        QVERIFY(s.unlocked());
        const auto before=bytes(file);
        const auto current=s.activeOfflineProject();
        const auto currentBook=s.loadScenarioBook();
        const auto url=QUrl::fromLocalFile(file);
        const auto preview=s.inspectProjectHandoff(url);
        QVERIFY(preview["canImport"].toBool());
        s.navigateTo("project-review");
        s.chooseHandoffReviewFile(0,url);
        s.chooseHandoffReviewFile(1,url);
        s.compareHandoffReviewFiles();
        QVERIFY(s.handoffReviewState()["compared"].toBool());
        QCOMPARE(s.activeOfflineProject(),current);
        QCOMPARE(s.loadScenarioBook(),currentBook);
        QCOMPARE(bytes(file),before);
        s.navigateTo("project-handoff");
        QVERIFY(s.importProjectHandoff(preview["token"].toString())["ok"].toBool());
    }

    void equivalentSerialization()
    {
        QTemporaryDir d;
        const auto p=fixture(), b=book(p);
        const auto doc=QJsonDocument(ProjectHandoff::encode(p,b));
        const auto left=d.filePath("one.fshandoff"), right=d.filePath("two.fshandoff");
        QVERIFY(replace(left,doc.toJson(QJsonDocument::Compact)));
        QVERIFY(replace(right,doc.toJson(QJsonDocument::Indented)));
        HandoffReview r;
        r.choose(0,QUrl::fromLocalFile(left));r.choose(1,QUrl::fromLocalFile(right));
        QVERIFY(side(r,0)["sha256"]!=side(r,1)["sha256"]);
        QCOMPARE(side(r,0)["scope"],side(r,1)["scope"]);
        r.compare();
        QVERIFY(r.state()["compared"].toBool());
        QVERIFY(r.state()["sameId"].toBool());
        QCOMPARE(r.state()["changeCount"].toInt(),0);
    }
};
QTEST_GUILESS_MAIN(TestProjectComparison)
#include "tst_project_comparison.moc"
