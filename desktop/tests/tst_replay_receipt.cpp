#include "core/HandoffReview.h"
#include "core/OfflineProject.h"
#include "core/ProjectHandoff.h"
#include "core/ReplayReceipt.h"
#include "core/ScenarioBook.h"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QSaveFile>
#include <QTemporaryDir>
#include <QtTest>

using namespace FireSystem;
namespace {
QJsonObject project(bool alternate,bool miswired=false)
{
    auto result=OfflineProject::defaults();
    result["projectId"]=alternate?"inspection-b":"inspection-a";
    result["name"]="Private display label";
    auto graph=QJsonDocument::fromJson(R"json({"format":"firesystem.scan-graph","version":1,"scanMs":100,
      "inputs":[{"id":"request","physical":"DI3","kind":"digital","ttlMs":900}],
      "outputs":[{"id":"indicator","physical":"DO1","maxPulseMs":400}],
      "flags":[],
      "nodes":[{"id":"asked","op":"eq","input":"request","value":1},{"id":"steady","op":"held","a":"asked","ms":200}],
      "actions":[{"id":"show","op":"log","when":"asked","code":"USER.INSPECTION","text":"Private custom message"}]
    })json").object();
    auto rows=graph["actions"].toArray();auto log=rows[0].toObject();
    if(alternate)log["when"]="steady";
    rows[0]=log;graph["actions"]=rows;
    if(miswired) {
        auto inputs=graph["inputs"].toArray();auto row=inputs[0].toObject();
        row["physical"]="DI7";inputs[0]=row;graph["inputs"]=inputs;
    }
    result["workflow"]=graph;
    return result;
}
QJsonObject book(const QJsonObject &p,bool populate)
{
    auto r=ScenarioBook::blank(p["projectId"].toString());
    if(populate)r["cases"]=QJsonDocument::fromJson(R"json([{
       "id":"case-1","name":"Private scenario label","endMs":500,
       "samples":[{"timeMs":100,"input":"request","physical":"DI3","value":1}],
       "expectations":[{"kind":"occurs","subject":"show","code":"USER.INSPECTION","fromMs":100,"toMs":160},
                       {"kind":"output","subject":"indicator","on":false}]}])json").array();
    return r;
}
QString putPack(const QString &path,bool alternate,bool miswired=false)
{
    const auto p=project(alternate,miswired);
    return ProjectHandoff::write(path,ProjectHandoff::encode(p,book(p,!alternate)));
}
QByteArray bytes(const QString &path)
{
    QFile f(path);return f.open(QIODevice::ReadOnly)?f.readAll():QByteArray();
}
bool replace(const QString &path,const QByteArray &b)
{
    QSaveFile f(path);
    return f.open(QIODevice::WriteOnly) && f.write(b)==b.size() && f.commit();
}
QVariantMap receipt(const HandoffReview &s){return s.state()["receipt"].toMap();}
QVariantMap verification(const HandoffReview &s){return receipt(s)["verification"].toMap();}
void choose(HandoffReview &s,const QString &left,const QString &right)
{
    s.choose(0,QUrl::fromLocalFile(left));s.choose(1,QUrl::fromLocalFile(right));
}
}

class TestReplayReceipt: public QObject {
    Q_OBJECT
private slots:
    void coldVerificationKeepsOldFailureAndDoesNotSaveATestPass()
    {
        QTemporaryDir d;QVERIFY(d.isValid());
        const auto left=d.filePath("left.fshandoff"),right=d.filePath("right.fshandoff"),path=d.filePath("new.fsreceipt");
        QVERIFY(putPack(left,false).isEmpty());QVERIFY(putPack(right,true).isEmpty());
        const auto a=bytes(left),b=bytes(right);
        {
            HandoffReview author;choose(author,left,right);
            QVERIFY(!author.saveReceipt(QUrl::fromLocalFile(path))["ok"].toBool());
            QVERIFY(!QFileInfo::exists(path));
            author.selectReplayCase("case-1");author.replay();
            QCOMPARE(author.state()["replay"].toMap()["right"].toMap()["status"],"fail");
            const auto result=author.saveReceipt(QUrl::fromLocalFile(path));
            QVERIFY2(result["ok"].toBool(),qPrintable(result["error"].toString()));
            const auto saved=bytes(path);
            QVERIFY(!author.saveReceipt(QUrl::fromLocalFile(path))["ok"].toBool());
            QCOMPARE(bytes(path),saved);
        }
        const auto saved=bytes(path);
        for(const auto &field:{"samples","expectations","Private display label","Private custom message",
             "Private scenario label","USER.INSPECTION","physical","projectName","utc","left.fshandoff"})
            QVERIFY2(!saved.contains(field),field);
        HandoffReview reader;
        reader.openReceipt(QUrl::fromLocalFile(path));
        QVERIFY(receipt(reader)["error"].toString().isEmpty());
        QVERIFY(verification(reader).isEmpty());
        QVERIFY(!receipt(reader)["canVerify"].toBool());
        choose(reader,left,right);
        QVERIFY(receipt(reader)["exactSources"].toBool());
        reader.verifyReceipt();
        QCOMPARE(verification(reader)["status"],"matched");
        QCOMPARE(verification(reader)["rerun"].toMap()["right"].toMap()["status"],"fail");
        QVERIFY(reader.state()["replay"].toMap().isEmpty());
        QCOMPARE(bytes(left),a); QCOMPARE(bytes(right),b); QCOMPARE(bytes(path),saved);
    }
    void exactOrderAndEvidenceScope()
    {
        QTemporaryDir d;
        const auto left=d.filePath("left.fshandoff"),right=d.filePath("right.fshandoff"),path=d.filePath("new.fsreceipt");
        QVERIFY(putPack(left,false).isEmpty());QVERIFY(putPack(right,true,true).isEmpty());
        HandoffReview s;choose(s,left,right);s.selectReplayCase("case-1");s.replay();
        QVERIFY(s.saveReceipt(QUrl::fromLocalFile(path))["ok"].toBool());
        s.openReceipt(QUrl::fromLocalFile(path));s.verifyReceipt();
        QCOMPARE(verification(s)["status"],"unverifiable");
        QCOMPARE(verification(s)["rerun"].toMap()["right"].toMap()["status"],"incompatible");
        choose(s,right,left);QVERIFY(verification(s).isEmpty());
        s.verifyReceipt();QCOMPARE(verification(s)["status"],"unverifiable");
        QVERIFY(!verification(s).contains("rerun"));
        choose(s,left,right);s.verifyReceipt();QVERIFY(verification(s).contains("rerun"));
        // A valid but different right snapshot cannot be treated as original.
        QVERIFY(putPack(right,true).isEmpty());
        s.recheck(); QVERIFY(verification(s).isEmpty());
        s.verifyReceipt();QVERIFY(!verification(s).contains("rerun"));
        choose(s,left,right);s.verifyReceipt();QVERIFY(!verification(s).contains("rerun"));
        QVERIFY(replace(path,"broken"));
        s.recheck(); QVERIFY(!receipt(s)["error"].toString().isEmpty());
        QVERIFY(verification(s).isEmpty());
    }
    void truncatedReceiptCannotTurnRecordedFailureIntoAFullMatch()
    {
        QTemporaryDir d;
        const auto left=d.filePath("left.fshandoff"),right=d.filePath("right.fshandoff"),path=d.filePath("truncated.fsreceipt");
        auto p=project(false), g=p["workflow"].toObject();
        QJsonArray actions,samples;
        for(int i=0;i<8;++i)actions.append(QJsonObject{{"id",QString("item%1").arg(i)},{"op","log"},
            {"when","asked"},{"code","USER.INSPECTION"}});
        for(int i=0;i<80;++i)samples.append(QJsonObject{{"timeMs",i*100},{"input","request"},{"physical","DI3"},{"value",i%2}});
        g["actions"]=actions;p["workflow"]=g;
        auto b=book(p,true), c=b["cases"].toArray().first().toObject();
        c["endMs"]=7900;c["samples"]=samples;
        c["expectations"]=QJsonArray{
            QJsonObject{{"kind","absent"},{"subject","item0"},{"code","USER.INSPECTION"},{"fromMs",100},{"toMs",190}},
            QJsonObject{{"kind","occurs"},{"subject","item7"},{"code","USER.INSPECTION"},{"fromMs",7850},{"toMs",7900}}};
        b["cases"]=QJsonArray{c};
        QVERIFY(ProjectHandoff::write(left,ProjectHandoff::encode(p,b)).isEmpty());
        QVERIFY(ProjectHandoff::write(right,ProjectHandoff::encode(p,book(p,false))).isEmpty());
        {
            HandoffReview author;choose(author,left,right);
            author.selectReplayCase("case-1");author.replay();
            const auto saved=author.saveReceipt(QUrl::fromLocalFile(path));
            QVERIFY2(saved["ok"].toBool(),qPrintable(saved["error"].toString()));
        }
        HandoffReview reviewer;reviewer.openReceipt(QUrl::fromLocalFile(path));choose(reviewer,left,right);
        reviewer.verifyReceipt();
        QCOMPARE(verification(reviewer)["status"],"unverifiable");
        const auto side=verification(reviewer)["rerun"].toMap()["left"].toMap();
        QCOMPARE(side["status"],"fail");
        QVERIFY(side["executionComplete"].toBool());
        QVERIFY(!side["evidenceComplete"].toBool());
        QVERIFY(side["omittedRecords"].toInt()>0);
    }
    void malformedAndRehashedAlterationStillNeedsOriginalEngine()
    {
        QTemporaryDir d;
        const auto left=d.filePath("left.fshandoff"),right=d.filePath("right.fshandoff"),path=d.filePath("new.fsreceipt");
        QVERIFY(putPack(left,false).isEmpty());QVERIFY(putPack(right,true).isEmpty());
        HandoffReview s;choose(s,left,right);s.selectReplayCase("case-1");s.replay();
        QVERIFY(s.saveReceipt(QUrl::fromLocalFile(path))["ok"].toBool());
        const auto good=bytes(path);
        const auto parsed=ReplayReceipt::decode(good);
        QVERIFY2(parsed.error.isEmpty(),qPrintable(parsed.error));
        QVERIFY(!ReplayReceipt::decode(good.left(good.size()-1)).error.isEmpty());
        QVERIFY(ReplayReceipt::decode(good+"\n").error.isEmpty());
        auto duplicate=good;
        duplicate.insert(1,"\"version\":1,");
        QVERIFY(!ReplayReceipt::decode(duplicate).error.isEmpty());
        QVERIFY(!ReplayReceipt::decode(QByteArray(ReplayReceipt::maxBytes+1,' ')).error.isEmpty());
        auto raw=QJsonDocument::fromJson(good).object();raw["version"]=2;
        QVERIFY(!ReplayReceipt::decode(QJsonDocument(raw).toJson()).error.isEmpty());
        auto forged=parsed.observation;
        auto rows=forged["observations"].toArray();
        auto entry=rows[0].toObject(), known=entry["left"].toObject();
        known["timeMs"]=101;entry["left"]=known;rows[0]=entry;forged["observations"]=rows;
        const auto encoded=ReplayReceipt::encode(forged);
        QVERIFY(!encoded.isEmpty()); QVERIFY(ReplayReceipt::decode(encoded).error.isEmpty());
        QVERIFY(replace(path,encoded));
        s.openReceipt(QUrl::fromLocalFile(path));QVERIFY(verification(s).isEmpty());
        s.verifyReceipt();
        QCOMPARE(verification(s)["status"],"different");
        QCOMPARE(verification(s)["location"],"observations[1]");
        QCOMPARE(bytes(path),encoded);
        forged["caseSha256"]=QString(64,'0');
        QVERIFY(replace(path,ReplayReceipt::encode(forged)));
        s.openReceipt(QUrl::fromLocalFile(path));s.verifyReceipt();
        QCOMPARE(verification(s)["status"],"unverifiable");
        QVERIFY(!verification(s).contains("rerun"));
        forged["privateFilePath"]="/fiction/example";
        QVERIFY(ReplayReceipt::encode(forged).isEmpty());
    }
};
QTEST_GUILESS_MAIN(TestReplayReceipt)
#include "tst_replay_receipt.moc"
