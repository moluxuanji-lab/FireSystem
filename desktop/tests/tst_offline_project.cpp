#include <QtTest>
#include <QJsonArray>
#include <QJsonDocument>
#include "core/OfflineProject.h"
#include "core/WorkflowPreview.h"
using namespace FireSystem;

namespace {
QJsonObject network(QString addr="192.168.10.2", QString mask="255.255.255.0", QString gw="192.168.10.1") {
    return {{"mode","static"},{"address",addr},{"mask",mask},{"gateway",gw}};
}
QJsonObject canWith(const QJsonArray &allow) {return {{"bitrate",500000},{"allow",allow}};}
QJsonObject filter(bool ext, int id) {return {{"extended",ext},{"id",id}};}
}
class TestOfflineProject : public QObject {
    Q_OBJECT
private slots:
    void acceptsLocalVariants();
    void formatsAndAddressValidation_data();
    void formatsAndAddressValidation();
    void canValidation();
    void serialValidation();
};

void TestOfflineProject::acceptsLocalVariants() {
    auto a=OfflineProject::defaults(); QVERIFY(OfflineProject::error(a).isEmpty());
    auto b=a; b["projectId"]="bus-b"; b["name"]="Fixture B"; b["ethernet"]=network();
    b["can"]=canWith({filter(false,0x123),filter(true,0x123),filter(true,0x1fffffff)});
    b["rs485"]=QJsonObject{{"baud",115200},{"dataBits",7},{"parity","even"},{"stopBits",2}};
    auto w=b["workflow"].toObject(); w["channel"]="T2"; w["thresholdC"]=95; b["workflow"]=w;
    QVERIFY(OfflineProject::error(b).isEmpty());
    const auto sameExecutableSamples=QJsonArray{QJsonObject{{"timeMs",0},{"channel","T1"},{"valueC",80}}};
    QCOMPARE(WorkflowPreview::replay(a["workflow"].toObject(),sameExecutableSamples)["journal"].toObject()["records"].toArray().size(),4);
    QCOMPARE(WorkflowPreview::replay(b["workflow"].toObject(),sameExecutableSamples)["journal"].toObject()["records"].toArray().size(),2);
    QVERIFY(OfflineProject::allowsCan(b,0x123,false)); QVERIFY(OfflineProject::allowsCan(b,0x123,true));
    QVERIFY(!OfflineProject::allowsCan(b,0x124,true)); QVERIFY(OfflineProject::allowsCan(b,0x1fffffff,true));
    b["can"]=canWith({}); QVERIFY(OfflineProject::error(b).isEmpty()); QVERIFY(!OfflineProject::allowsCan(b,0x123,false));
    b["ethernet"]=network("192.168.10.2","255.255.255.252",""); QVERIFY(OfflineProject::error(b).isEmpty());
}
void TestOfflineProject::formatsAndAddressValidation_data() {
    QTest::addColumn<QByteArray>("obj");
    auto add=[](const char *name, const char *key, const QJsonValue &v) {
        auto p=OfflineProject::defaults(); p[key]=v; QTest::newRow(name)<<QJsonDocument(p).toJson();
    };
    add("not-project","format","device-profile"); add("unsupported-version","version",2);
    add("unexpected-key","extra","unsupported"); add("invalid-id","projectId","with space");
    add("blank-name","name","   "); add("invalid-workflow","workflow",QJsonObject{});
    add("dhcp-with-static-fields","ethernet",QJsonObject{{"mode","dhcp"},{"address","192.168.1.2"}});
    add("non-contiguous-mask","ethernet",network("192.168.10.2","255.0.255.0"));
    add("nondecimal","ethernet",network("0xc0.168.10.2")); add("too-high-octet","ethernet",network("192.168.10.256"));
    add("ambiguous-leading-zero","ethernet",network("192.168.010.2"));
    add("network-address","ethernet",network("192.168.10.0")); add("broadcast","ethernet",network("192.168.10.255"));
    add("loopback","ethernet",network("127.0.0.1")); add("multicast","ethernet",network("224.0.0.1"));
    add("zero-mask","ethernet",network("192.168.10.2","0.0.0.0","")); add("unsupported-point-to-point","ethernet",network("192.168.10.2","255.255.255.254",""));
    add("bad-gateway","ethernet",network("192.168.10.2","255.255.255.0","192.168.11.1"));
    add("multicast-gateway-large-subnet","ethernet",network("192.168.10.2","128.0.0.0","224.0.0.1"));
    add("reserved-gateway-large-subnet","ethernet",network("10.0.0.2","128.0.0.0","0.0.0.1"));
    add("loopback-gateway-large-subnet","ethernet",network("10.0.0.2","128.0.0.0","127.0.0.1"));
    add("class-e-gateway-large-subnet","ethernet",network("192.168.10.2","128.0.0.0","240.0.0.1"));
    add("self-gateway","ethernet",network("192.168.10.2","255.255.255.0","192.168.10.2"));
}
void TestOfflineProject::formatsAndAddressValidation() {
    QFETCH(QByteArray,obj); QVERIFY(!OfflineProject::error(QJsonDocument::fromJson(obj).object()).isEmpty());
}
void TestOfflineProject::canValidation() {
    for (auto list:QList<QJsonArray>{{filter(true,-1)},{filter(false,0x800)},{filter(true,0x20000000)},
             {filter(false,1),filter(false,1)},{QJsonObject{{"extended","true"},{"id",1}}}}) {
        auto p=OfflineProject::defaults(); p["can"]=canWith(list); QVERIFY(!OfflineProject::error(p).isEmpty());
    }
    auto p=OfflineProject::defaults(); auto c=canWith({}); c["bitrate"]=333333; p["can"]=c;
    QVERIFY(!OfflineProject::error(p).isEmpty());
    QJsonArray list; for(int n=0;n<65;++n)list.append(filter(false,n));
    p["can"]=canWith(list); QVERIFY(!OfflineProject::error(p).isEmpty());
}
void TestOfflineProject::serialValidation() {
    for(const auto &item:QList<QPair<QString,QJsonValue>>{{"baud",0},{"parity","mark"},{"stopBits",1.5},{"dataBits",9}}) {
        auto p=OfflineProject::defaults(); auto r=p["rs485"].toObject(); r[item.first]=item.second;p["rs485"]=r;
        QVERIFY(!OfflineProject::error(p).isEmpty());
    }
}
QTEST_APPLESS_MAIN(TestOfflineProject)
#include "tst_offline_project.moc"
