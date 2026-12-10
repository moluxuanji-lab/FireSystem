#include "ProjectComparison.h"
#include "ScenarioBook.h"

#include <QHash>
#include <QJsonArray>
#include <QSet>
#include <QStringList>
#include <functional>

namespace FireSystem::ProjectComparison {
namespace {
using Object = QJsonObject;
using Key = std::function<QString(const Object &)>;
const QJsonValue missing(QJsonValue::Undefined);

QString show(const QJsonValue &v, const QString &field)
{
    if (v.isUndefined()) return QStringLiteral("未设置");
    if (v.isNull()) return field == "value" ? QStringLiteral("离线") : QStringLiteral("空");
    if (v.isBool()) return v.toBool() ? QStringLiteral("是") : QStringLiteral("否");
    if (v.isDouble()) {
        const bool duration = field.endsWith("Ms") || field == "ms";
        return QString::number(v.toInteger()) + (duration ? QStringLiteral(" ms") : QString());
    }
    if (v.isString()) return v.toString().isEmpty() ? QStringLiteral("（空字符串）") : v.toString();
    if (v.isArray()) {
        QStringList values;
        for (const auto &item : v.toArray())
            values.append(QString::number(values.size()+1)+QStringLiteral(". ")+show(item,{}));
        return values.isEmpty() ? QStringLiteral("空列表") : values.join(QChar(10));
    }
    return QStringLiteral("已设置");
}

QVariantMap field(const QString &key, const QJsonValue &left, const QJsonValue &right)
{
    return {{"key", key}, {"left", show(left,key)}, {"right", show(right,key)},
            {"leftPresent", !left.isUndefined()}, {"rightPresent", !right.isUndefined()}};
}

QVariantList differences(const Object &left, const Object &right,
                         const QSet<QString> &exclude = {}, bool all = false)
{
    auto names = left.keys();
    for (const auto &k : right.keys()) if (!left.contains(k)) names.append(k);
    names.sort();
    QVariantList result;
    for (const auto &k : names)
        if (!exclude.contains(k) && (all || left.value(k) != right.value(k)))
            result.append(field(k,left.value(k),right.value(k)));
    return result;
}

struct Section {
    QVariantList entries;
    void record(const QString &kind, const QString &area, const QString &item, const QVariantList &fields,
                int leftIndex = -1, int rightIndex = -1)
    {
        entries.append(QVariantMap{{"kind",kind},{"area",area},{"item",item},{"fields",fields},
                                   {"leftIndex",leftIndex},{"rightIndex",rightIndex}});
    }
    QVariantMap output(const QString &id) const
    {
        QVariantMap summary{{"added",0},{"removed",0},{"changed",0},{"order",0}};
        for (const auto &e : entries) {
            const auto kind=e.toMap()["kind"].toString();
            summary[kind]=summary[kind].toInt()+1;
        }
        return {{"id",id},{"rows",entries},{"summary",summary}};
    }
};

QString id(const Object &o) { return o["id"].toString(); }
QString inputId(const Object &o) { return o["input"].toString(); }
QString canId(const Object &o)
{
    return QStringLiteral("%1:0x%2").arg(o["extended"].toBool() ? "X" : "S",
                                        QString::number(o["id"].toInteger(),16).toUpper());
}
QString sampleId(const Object &o)
{
    return QStringLiteral("%1 ms · %2").arg(o["timeMs"].toInt()).arg(inputId(o));
}
QString expectId(const Object &o)
{
    return o["kind"].toString()+" · "+o["subject"].toString()
        +(o.contains("code") ? " · "+o["code"].toString() : QString());
}
using Keys = QList<QString>;

Keys baseKeys(const QJsonArray &a, const Key &key)
{
    Keys out;
    for (const auto &value : a) out.append(key(value.toObject()));
    return out;
}

QPair<Keys,Keys> expectationKeys(const QJsonArray &left, const QJsonArray &right)
{
    const auto a=baseKeys(left,expectId), b=baseKeys(right,expectId);
    QHash<QString,int> ac,bc;
    for (const auto &key : a) ++ac[key];
    for (const auto &key : b) ++bc[key];
    const auto dedup = [&](const QJsonArray &array, const Keys &base) {
        Keys out;
        QHash<QString,int> repetitions;
        for (qsizetype i=0; i<array.size(); ++i) {
            auto key=base.at(i);
            // Without per-assertion IDs, only pair different definitions when
            // the kind/subject/code is unique on both sides. Otherwise match
            // complete definitions and keep the multiplicity of identical rows.
            if (ac.value(key)>1 || bc.value(key)>1) {
                key+=QChar(0x1f)+ScenarioBook::digest(array.at(i).toObject());
                key+=QChar(0x1f)+QString::number(++repetitions[key]);
            }
            out.append(key);
        }
        return out;
    };
    return {dedup(left,a),dedup(right,b)};
}

using PairHandler = std::function<void(const Object &,const Object &,const QString &)>;
void collection(Section &section, const QString &area, const QJsonArray &left, const QJsonArray &right,
                const Keys &leftKey, const Keys &rightKey, const Key &label,
                const QSet<QString> &exclude = {}, const PairHandler &extra = {})
{
    QHash<QString,int> before,after;
    for (qsizetype i=0; i<left.size(); ++i) before.insert(leftKey.at(i),int(i));
    for (qsizetype i=0; i<right.size(); ++i) after.insert(rightKey.at(i),int(i));

    QStringList lOrder,rOrder;
    std::function<QString(const QString &,const QJsonObject &)> orderItem = [](const QString &key,const Object &o) {
        if (!key.contains(QChar(0x1f))) return key;
        const auto detail = o["kind"]=="output" ? show(o.value("on"),"on")
            : show(o.value("fromMs"),"fromMs")+QStringLiteral("–")+show(o.value("toMs"),"toMs");
        return key.section(QChar(0x1f),0,0)+QStringLiteral("（")+detail+QStringLiteral("）");
    };
    Keys lShared,rShared;
    for (qsizetype i=0; i<left.size(); ++i) {
        const auto l=left.at(i).toObject();
        const auto key=leftKey.at(i);
        const int j=after.value(key,-1);
        if (j<0) {
            section.record("removed",area,label(l),differences(l,{},exclude),int(i),-1);
            if (extra) extra(l,{},label(l));
            continue;
        }
        lShared.append(key);
        lOrder.append(orderItem(key,l));
        const auto r=right.at(j).toObject();
        const auto changes=differences(l,r,exclude);
        if (!changes.isEmpty()) section.record("changed",area,label(l),changes,int(i),j);
        if (extra) extra(l,r,label(l));
    }
    for (qsizetype j=0; j<right.size(); ++j) {
        const auto r=right.at(j).toObject();
        const auto key=rightKey.at(j);
        if (!before.contains(key)) {
            section.record("added",area,label(r),differences({},r,exclude),-1,int(j));
            if (extra) extra({},r,label(r));
        } else {
            rShared.append(key);
            rOrder.append(orderItem(key,r));
        }
    }
    if (lShared != rShared) {
        section.record("order",area,QStringLiteral("共有条目的相对顺序"),{
            field("order",QJsonArray::fromStringList(lOrder),QJsonArray::fromStringList(rOrder))});
    }
}

void byKey(Section &section, const QString &area, const QJsonArray &left, const QJsonArray &right,
           const Key &key, const QSet<QString> &exclude = {},const PairHandler &extra = {})
{
    collection(section,area,left,right,baseKeys(left,key),baseKeys(right,key),key,exclude,extra);
}

void parameters(Section &section,const QString &area,const Object &left,const Object &right,
                const QSet<QString> &exclude={})
{
    const auto changed=differences(left,right,exclude);
    if (!changed.isEmpty()) section.record("changed",area,{},changed);
}
}

QVariantList groups(const ProjectHandoff::Bundle &left, const ProjectHandoff::Bundle &right)
{
    if (!left.error.isEmpty() || !right.error.isEmpty() || left.project.isEmpty() || right.project.isEmpty())
        return {};
    const auto &l=left.project, &r=right.project;
    Section project,network,buses,routing,flow,scenario;
    parameters(project,"project",l,r,{"ethernet","can","rs485","rxMap","workflow"});
    parameters(network,"ethernet",l["ethernet"].toObject(),r["ethernet"].toObject());
    const auto canL=l["can"].toObject(), canR=r["can"].toObject();
    parameters(buses,"can",canL,canR,{"allow"});
    byKey(buses,"allow",canL["allow"].toArray(),canR["allow"].toArray(),canId);
    parameters(buses,"rs485",l["rs485"].toObject(),r["rs485"].toObject());
    if (l.contains("rxMap") != r.contains("rxMap"))
        routing.record("changed","rxMap",{},{
            field("mappingList",l.contains("rxMap")?QJsonValue(true):missing,r.contains("rxMap")?QJsonValue(true):missing)});
    byKey(routing,"rxMap",l["rxMap"].toArray(),r["rxMap"].toArray(),inputId);

    const auto graphL=l["workflow"].toObject(),graphR=r["workflow"].toObject();
    static const QStringList graphKeys={"inputs","outputs","flags","nodes","actions"};
    parameters(flow,"flow",graphL,graphR,{"inputs","outputs","flags","nodes","actions"});
    for (const auto &k : graphKeys) byKey(flow,k,graphL[k].toArray(),graphR[k].toArray(),id);

    byKey(scenario,"cases",left.book["cases"].toArray(),right.book["cases"].toArray(),id,
        {"samples","expectations"},[&](const Object &a,const Object &b,const QString &key) {
            const auto leftSamples=a["samples"].toArray(), rightSamples=b["samples"].toArray();
            byKey(scenario,"samples "+key,leftSamples,rightSamples,sampleId);
            const auto leftExpect=a["expectations"].toArray(), rightExpect=b["expectations"].toArray();
            const auto [lk,rk]=expectationKeys(leftExpect,rightExpect);
            collection(scenario,"expectations "+key,leftExpect,rightExpect,lk,rk,expectId);
        });
    return {project.output("project"), network.output("network"), buses.output("buses"), routing.output("routing"),
            flow.output("flow"), scenario.output("scenario")};
}
}
