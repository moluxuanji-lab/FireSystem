#include "SettingsService.h"
#include "ProjectImage.h"
#include <QRegularExpression>
#include <QCryptographicHash>
#include "SimulationJournal.h"
#include "WorkflowPreview.h"
#include "OfflineProject.h"
#include "GraphPreview.h"
#include "GraphConnection.h"
#include "ScenarioBook.h"
#include "ProjectHandoff.h"
#include "InputMigration.h"

#include <QJsonArray>

#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QLockFile>
#include <QUuid>
#include <QSaveFile>
#include <QStandardPaths>
#include <QTimeZone>
#include <QUrl>

namespace FireSystem {

SettingsService::SettingsService(const QString &storageDir, int pbkdf2Rounds, QObject *parent)
    : QObject(parent)
    , m_storageDir(storageDir)
    , m_accounts(storageDir, pbkdf2Rounds)
    , m_files(storageDir, &m_accounts)
    , m_prefs(storageDir)
    , m_templates(storageDir)
{
    const PreferencesData prefs = m_prefs.load();
    m_i18n.setLang(prefs.lang);
    m_theme = prefs.theme;

    QString initErr;
    m_accounts.initialize(&initErr);
    m_virtualBench.setOfflineStore(storageDir);
    connect(&m_handoffReview,&HandoffReview::changed,this,&SettingsService::handoffReviewChanged);

    m_currentPage = accessLanding();
}

namespace {

// The sidebar, settings directory and route guard use the same page hierarchy.
struct PageEntry {
    const char *id;
    const char *label;
    const char *glyph;
    const char *section;
};

constexpr PageEntry pages[] = {
    {"operations", "运行监控", "pulse", ""},
    {"overview", "运行总览", "grid", "operations"},
    {"monitor", "设备监控", "pulse", "operations"},
    {"alarms", "告警中心", "bell", "operations"},
    {"engineering", "工程配置", "sliders", ""},
    {"config", "参数配置", "sliders", "engineering"},
    {"protocol", "协议设计", "network", "engineering"},
    {"workflow", "流程设计", "flow", "engineering"},
    {"graph-designer","可编程流程图","flow","engineering"},
    {"scenario-book","验收工况","log","engineering"},
    {"project-handoff","工程交接","folder","engineering"},
    {"project-review","版本比对","folder","engineering"},
    {"input-migration","输入迁移","folder","engineering"},
    {"maintenance", "维护工具", "settings", ""},
    {"controls", "控制与气瓶", "bottle", "maintenance"},
    {"upgrade", "固件升级", "up", "maintenance"},
    {"logs", "日志与审计", "log", "maintenance"},
    {"terminal", "终端工具", "terminal", "maintenance"},
    {"settings", "设置", "settings", ""},
    {"settings-accounts", "账号", "user", "settings"},
    {"settings-license", "许可证", "key", "settings"},
    {"settings-templates", "项目模板", "folder", "settings"},
    {"settings-general", "通用", "sliders", "settings"},
    {"settings-about", "关于", "help", "settings"},
    {"help", "帮助", "help", ""},
    {"login", "登录", "user", ""},
    {"projects", "项目选择", "folder", "engineering"},
};

bool isKnownPage(const QString &id)
{
    for (const auto &page : pages) {
        if (id == QLatin1String(page.id)) return true;
    }
    return false;
}

} // namespace

QVariantList SettingsService::navigationPages() const
{
    QVariantList entries;
    for (const auto &page : pages) {
        entries.append(QVariantMap{
            {QStringLiteral("id"), QString::fromLatin1(page.id)},
            {QStringLiteral("label"), QString::fromUtf8(page.label)},
            {QStringLiteral("glyph"), QString::fromLatin1(page.glyph)},
            {QStringLiteral("section"), QString::fromLatin1(page.section)}
        });
    }
    return entries;
}

bool SettingsService::signedIn() const
{
    return m_accounts.current().has_value();
}

bool SettingsService::licensed() const
{
    return m_files.licenseStatus().licensed;
}

bool SettingsService::unlocked() const
{
    return licensed() && signedIn();
}

bool SettingsService::canManage() const
{
    if (!unlocked()) return false;
    const auto actor = m_accounts.current();
    return actor.has_value() && AccountManager::can(actor->role, QStringLiteral("accounts"));
}

bool SettingsService::canIssue() const
{
    const auto actor = m_accounts.current();
    return actor.has_value() && AccountManager::can(actor->role, QStringLiteral("issueFiles"));
}

bool SettingsService::canRecover() const
{
    return m_accounts.canRecover();
}

QString SettingsService::currentAccountId() const
{
    const auto actor = m_accounts.current();
    return actor.has_value() ? actor->id : QString();
}

QString SettingsService::currentAccountRole() const
{
    const auto actor = m_accounts.current();
    return actor.has_value() ? actor->role : QString();
}

QString SettingsService::computerName() const
{
    return m_files.computerName();
}

QString SettingsService::licenseNotAfter() const
{
    return m_files.licenseStatus().notAfter;
}

QString SettingsService::licenseRequestId() const
{
    const auto req = m_files.localRequest(QStringLiteral("license"));
    return req.has_value() ? req->value(QStringLiteral("id")).toString() : QString();
}

QString SettingsService::recoveryRequestId() const
{
    const auto req = m_files.localRequest(QStringLiteral("recovery"));
    return req.has_value() ? req->value(QStringLiteral("id")).toString() : QString();
}

int SettingsService::accountGeneration() const
{
    return m_accounts.generation();
}

QString SettingsService::lang() const
{
    return m_i18n.lang();
}

QString SettingsService::theme() const
{
    return m_theme;
}

void SettingsService::setAccountSearchQuery(const QString &query)
{
    if (m_accountSearchQuery == query) return;
    m_accountSearchQuery = query;
    emit stateChanged();
}

QVariantList SettingsService::accountsModel() const
{
    if (!canManage()) {
        return {};
    }
    QString err;
    const QVariantList all = m_accounts.list(&err);
    if (m_accountSearchQuery.trimmed().isEmpty()) {
        return all;
    }
    const QString needle = m_accountSearchQuery.toLower();
    QVariantList filtered;
    for (const QVariant &v : all) {
        const QVariantMap row = v.toMap();
        const QString id = row.value(QStringLiteral("id")).toString();
        const QString role = row.value(QStringLiteral("role")).toString();
        QString zhRole = QStringLiteral("操作员");
        if (role == QLatin1String("admin")) zhRole = QStringLiteral("管理员");
        else if (role == QLatin1String("debugger")) zhRole = QStringLiteral("调试员");
        const QString localizedRole = m_i18n.tr(zhRole);
        const QString hay = (id + QLatin1Char(' ') + zhRole + QLatin1Char(' ') + localizedRole).toLower();
        if (hay.contains(needle)) {
            filtered.append(row);
        }
    }
    return filtered;
}

QString SettingsService::templateId() const { return m_templates.templateId(); }
QString SettingsService::templateBoardId() const { return m_templates.boardId(); }
QString SettingsService::templateVersion() const { return m_templates.version(); }
QString SettingsService::templateReviewStatus() const { return m_templates.reviewStatus(); }

bool SettingsService::pendingImportHasAppearance() const
{
    return m_pendingSettings.has_value() && m_pendingSettings->hasAppearance;
}

int SettingsService::pendingImportAccountCount() const
{
    return m_pendingSettings.has_value() ? m_pendingSettings->accounts.size() : 0;
}

QVariantMap SettingsService::issuedLicenseRequest() const
{
    return m_issuedLicenseReq.has_value() ? m_issuedLicenseReq->toVariantMap() : QVariantMap{};
}

QVariantMap SettingsService::issuedRecoveryRequest() const
{
    return m_issuedRecoveryReq.has_value() ? m_issuedRecoveryReq->toVariantMap() : QVariantMap{};
}

namespace {
QString allowedLocalPath(const QUrl &url)
{
    const QString path = QDir::fromNativeSeparators(url.toLocalFile());
    return url.isLocalFile() && url.host().isEmpty() && QDir::isAbsolutePath(path) && !path.startsWith("//")
        ? path : QString();
}
}

QVariantMap SettingsService::selectToolProvider(const QString &id){
    if(!unlocked())return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    auto r=m_registeredTools.select(id);emit virtualBenchChanged();return r;
}
QVariantMap SettingsService::registeredToolAction(const QString &op,const QVariantMap &args){
    if(!unlocked())return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    auto r=m_registeredTools.run(op,args);QString error;
    QJsonObject data{{"format","firesystem.maintenance-audit"},{"version",1},{"records",QJsonArray::fromVariantList(m_registeredTools.state()["history"].toList())}};
    r["journalSaved"]=writeJsonFile(QDir(m_storageDir).filePath("maintenance-tools.audit.json"),data,&error);
    if(!r["journalSaved"].toBool())r["journalError"]=error;
    emit virtualBenchChanged();return r;
}
QVariantMap SettingsService::virtualAction(const QString &op,const QVariantMap &args)
{
    if(!unlocked())return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    const QDir dir(m_storageDir);
    const QString path=dir.filePath("virtual-session.simlog.json");
    QString error;
    const bool fresh=m_virtualBench.snapshot().value("events").toList().isEmpty();
    bool preserved=true;
    if(fresh) m_priorAuditPending=QFileInfo::exists(path);
    if(m_priorAuditPending){
        const auto last=readJsonFile(path,&error);
        preserved=last.has_value() && writeJsonFile(dir.filePath("virtual-previous.simlog.json"),*last,&error);
        if(preserved)m_priorAuditPending=false;
    }
    const QString seedPath=dir.filePath("virtual-factory.approved.json");
    const QJsonObject selected=QJsonObject::fromVariantMap(activeOfflineProject());
    auto sha=[](const QJsonObject &project){
        const auto bytes=compileSimulationProject(project);
        return bytes.isEmpty()?QString():QString::fromLatin1(QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex());
    };
    QVariantMap r;
    if(op=="provision-factory"){
        const QVariantMap state=m_virtualBench.snapshot();
        const QString expected=args.value("expectedDigest").toString(),actual=sha(selected);
        if(state["connected"].toBool()||state["pendingReadback"].toBool()||
           !args.value("confirmed").toBool()||actual.isEmpty()||expected!=actual)
            return {{"ok",false},{"error",QStringLiteral("仅可在断开模拟设备并明确确认当前工程版本后登记厂配")}};
        const QJsonObject approved{{"format","firesystem.approved-virtual-factory"},{"version",1},
            {"imageSha256",actual},{"project",selected}};
        if(!writeJsonFile(seedPath,approved,&error))return {{"ok",false},{"error",error}};
        m_virtualBench.setFactoryProject(selected);
        r=m_virtualBench.perform(op,{{"approvedDigest",actual}},selected);
    }else{
        bool factoryUnreadable=false;
        if(op=="start"&&!m_virtualBench.snapshot()["connected"].toBool()){
            // No product-specific fallback. The desk selection is intentionally
            // ignored when opening an already-provisioned simulation device.
            m_virtualBench.setFactoryProject({});
            if(QFileInfo::exists(seedPath)){
                const auto doc=readJsonFile(seedPath,&error);
                const auto project=doc?(*doc)["project"].toObject():QJsonObject{};
                const auto digest=sha(project);
                if(doc&&(*doc)["format"]=="firesystem.approved-virtual-factory"&&(*doc)["version"].toInt()==1&&
                    !digest.isEmpty()&&digest==(*doc)["imageSha256"].toString())m_virtualBench.setFactoryProject(project);
                else factoryUnreadable=true;
            }
        }
        r=m_virtualBench.perform(op,args,selected);
        if(factoryUnreadable)r["factoryUnavailableReason"]="approved-virtual-factory-unreadable";
    }
    const bool archived=preserved && writeJsonFile(path,m_virtualBench.journal(),&error);
    r["journalSaved"]=archived;if(!archived)r["journalError"]=error;
    emit virtualBenchChanged();return r;
}
void SettingsService::keepUiDraft(const QString &page,int epoch,const QVariantMap &fields)
{
    if(!unlocked()||epoch!=m_draftEpoch||(page!="project"&&page!="graph"&&page!="scenarios"))return;
    if(QJsonDocument(QJsonObject::fromVariantMap(fields)).toJson(QJsonDocument::Compact).size()>(page=="scenarios"?ScenarioBook::maxFileBytes+4096:kMaxJsonImportBytes))return;
    if (m_uiDrafts.value(page) != fields) {m_uiDrafts[page]=fields; emit uiDraftChanged();}
}
QVariantMap SettingsService::uiDraft(const QString &page) const
{
    return unlocked()?m_uiDrafts.value(page).toMap():QVariantMap{};
}
QVariantMap SettingsService::activeOfflineProject() const
{
    if (!unlocked()) return {};
    return (m_activeProject.isEmpty() ? OfflineProject::defaults() : m_activeProject).toVariantMap();
}

QVariantMap SettingsService::activateOfflineProject(const QVariantMap &project)
{
    return replaceProject(QJsonObject::fromVariantMap(project),{});
}
QString SettingsService::activeProjectDigest() const
{
    const auto image=compileSimulationProject(QJsonObject::fromVariantMap(activeOfflineProject()));
    return image.isEmpty()?QString():QString::fromLatin1(QCryptographicHash::hash(image,QCryptographicHash::Sha256).toHex());
}
QVariantMap SettingsService::applyProjectDomain(const QString &domain,const QVariantMap &value)
{
    auto current=QJsonObject::fromVariantMap(activeOfflineProject());
    if(domain=="graph")current["workflow"]=QJsonObject::fromVariantMap(value);
    else if(domain=="project"){
        const auto workflow=current.value("workflow");current=QJsonObject::fromVariantMap(value);current["workflow"]=workflow;
    }else return {{"ok",false},{"error",QStringLiteral("未知编辑区域")}};
    return replaceProject(current,domain);
}
QVariantMap SettingsService::replaceProject(const QJsonObject &data,const QString &consumedDomain)
{
    if (!pageAvailable(QStringLiteral("config"))) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    const auto reason=OfflineProject::error(data);if(!reason.isEmpty())return {{"ok",false},{"error",reason}};
    const auto keep = !consumedDomain.isEmpty() && data["projectId"] == m_activeProject["projectId"];
    publishProject(data, consumedDomain, keep ? m_scenarioRevision : QString());
    return {{"ok", true}};
}

void SettingsService::publishProject(const QJsonObject &data, const QString &consumedDomain, const QString &scenarioRevision)
{
    m_inputMigrationCheck.reset();
    const auto inherited = !consumedDomain.isEmpty() && !scenarioRevision.isEmpty()
        && scenarioRevision == m_scenarioRevision ? loadScenarioStorage(m_activeProject) : QJsonObject();
    m_scenarioInheritedBook = inherited["ok"].toBool() ? inherited["document"].toObject() : QJsonObject();
    if (scenarioRevision.isEmpty()) m_scenarioRevisionProjectSha.clear();
    else if (consumedDomain.isEmpty() || scenarioRevision != m_scenarioRevision)
        m_scenarioRevisionProjectSha = ScenarioBook::digest(data);
    m_scenarioRevision = scenarioRevision;
    if(consumedDomain.isEmpty()){++m_draftEpoch;m_uiDrafts.clear();}
    else m_uiDrafts.remove(consumedDomain);
    m_activeProject=data;
    emit offlineProjectChanged();
}

QVariantMap SettingsService::importOfflineProject(const QUrl &url)
{
    if (!pageAvailable(QStringLiteral("config"))) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    const QString path=allowedLocalPath(url);
    if (path.isEmpty() || !QFileInfo(path).isFile())
        return {{"ok", false}, {"error", QStringLiteral("无法读取文件，请重新选择本地文件。")}};
    QString reason;
    const auto data=readJsonFile(path,&reason);
    return data ? activateOfflineProject(data->toVariantMap()) : QVariantMap{{"ok", false}, {"error",reason}};
}

QVariantMap SettingsService::exportOfflineProject(const QUrl &url, const QVariantMap &project) const
{
    if (!pageAvailable(QStringLiteral("config"))) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    const auto data=QJsonObject::fromVariantMap(project);
    QString reason=OfflineProject::error(data);
    if (!reason.isEmpty()) return {{"ok",false},{"error",reason}};
    const auto path=allowedLocalPath(url);
    if (path.isEmpty() || !writeJsonFile(path,data,&reason))
        return {{"ok", false}, {"error", reason.isEmpty() ? QStringLiteral("无法写入文件，请检查路径权限。") : reason}};
    return {{"ok",true}};
}

QVariantList SettingsService::simulationTemplates() const
{
    if(!pageAvailable(QStringLiteral("config")))return {};
    QFile file(":/qt/qml/FireSystem/UI/examples/projects/catalog.json");
    if(!file.open(QIODevice::ReadOnly))return {};
    return QJsonDocument::fromJson(file.read(32768)).array().toVariantList();
}
QVariantMap SettingsService::readSimulationTemplate(const QString &id) const
{
    bool allowed=false;for(const auto &item:simulationTemplates())if(item.toMap().value("id").toString()==id)allowed=true;
    if(!allowed)return {{"ok",false},{"error",QStringLiteral("未知的离线模板")}};
    QFile file(":/qt/qml/FireSystem/UI/examples/projects/"+id+".json");
    if(!file.open(QIODevice::ReadOnly))return {{"ok",false},{"error",QStringLiteral("无法读取离线模板")}};
    const auto p=QJsonDocument::fromJson(file.read(kMaxJsonImportBytes)).object();
    const auto reason=OfflineProject::error(p);
    if(!reason.isEmpty())return {{"ok",false},{"error",reason}};
    return {{"ok",true},{"project",p.toVariantMap()}};
}
QVariantMap SettingsService::canonicalWorkflow(const QVariantMap &w) const
{
    if(!unlocked())return {};
    return w.value("format")=="firesystem.scan-graph"?w:WorkflowPreview::asGraph(QJsonObject::fromVariantMap(w)).toVariantMap();
}

QVariantMap SettingsService::exportVirtualJournal(const QUrl &url) const
{
    if(!unlocked())return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    const auto path=allowedLocalPath(url);QString reason;
    if(path.isEmpty()||!writeJsonFile(path,m_virtualBench.journal(),&reason))
        return {{"ok",false},{"error",reason.isEmpty()?QStringLiteral("需要本地日志路径"):reason}};
    return {{"ok",true}};
}

QString SettingsService::inputMigrationPath(const QString &token) const
{
    return QDir(m_storageDir).filePath(QStringLiteral("input-migrations/input-migration-%1.fsmigration").arg(token));
}

QString SettingsService::scenarioBookPath(const QJsonObject &project) const
{
    if (!m_scenarioRevision.isEmpty() && project == m_activeProject)
        return QDir(m_storageDir).filePath(QStringLiteral("scenario-migration-%1-%2.json")
                                                  .arg(m_scenarioRevision, ScenarioBook::digest(project)));
    const auto prefix = ScenarioBook::digest(QJsonObject{{"projectId", project["projectId"]}});
    return QDir(m_storageDir).filePath(QStringLiteral("scenario-book-%1.json").arg(prefix));
}

QJsonObject SettingsService::loadScenarioStorage(const QJsonObject &project) const
{
    const auto path = scenarioBookPath(project);
    const QFileInfo entry(path);
    if (m_scenarioRevision.isEmpty() || project != m_activeProject)
        return ScenarioBook::load(path, project["projectId"].toString());
    if (entry.isSymLink())
        return {{"ok", false}, {"error", QStringLiteral("迁移工况存档不能是链接")}};
    if (entry.exists()) {
        const auto result = ScenarioBook::load(path, project["projectId"].toString());
        if (result["ok"].toBool() && result["document"].toObject()["scope"] != ProjectHandoff::scope(project))
            return {{"ok", false}, {"error", QStringLiteral("迁移工况存档与当前版本不匹配")}};
        return result;
    }
    if (!m_scenarioInheritedBook.isEmpty())
        return {{"ok", true}, {"document", m_scenarioInheritedBook}};
    const auto record = InputMigration::read(inputMigrationPath(m_scenarioRevision.left(36)));
    if (!record.error.isEmpty()) return {{"ok", false}, {"error", record.error}};
    const auto book = m_scenarioRevision.endsWith("-before") ? record.beforeBook : record.afterBook;
    return {{"ok", true}, {"document", book}};
}

QVariantMap SettingsService::scenarioContext() const
{
    if (!unlocked()) return {};
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto graph = QJsonObject::fromVariantMap(canonicalWorkflow(project["workflow"].toObject().toVariantMap()));
    const auto draft = QJsonObject::fromVariantMap(uiDraft("graph").value("graph").toMap());
    return {{"projectId", project["projectId"].toString()}, {"name", project["name"].toString()},
            {"projectSha256", ScenarioBook::digest(project)}, {"graphSha256", ScenarioBook::digest(graph)},
            {"graphDraftPending", (!draft.isEmpty() && draft != graph) || uiDraft("graph").value("rowPending").toBool()}, {"graph", graph.toVariantMap()},
            {"maxCases", ScenarioBook::maxCases}, {"maxSamples", ScenarioBook::maxSamples},
            {"maxExpectations", ScenarioBook::maxExpectations}};
}

namespace {
QVariantMap handoffError(const QString &error) { return {{"ok", false}, {"error", error}}; }

QString bookBinding(const QJsonObject &book, const QJsonObject &project)
{
    const auto saved = book.value("scope").toObject();
    if (saved.isEmpty()) return book["cases"].toArray().isEmpty() ? QStringLiteral("empty") : QStringLiteral("legacy");
    return saved == ProjectHandoff::scope(project) ? QStringLiteral("current") : QStringLiteral("stale");
}

QVariantMap handoffSummary(const QJsonObject &project, const QJsonObject &book)
{
    const auto cases = book["cases"].toArray();
    QStringList names;
    for (qsizetype i=0; i<cases.size() && i<3; ++i) names.append(cases.at(i).toObject()["name"].toString());
    const auto integrity = ProjectHandoff::encode(project,book)["integrity"].toObject();
    return {{"projectId",project["projectId"].toString()}, {"projectName",project["name"].toString()},
            {"scenarioCount",cases.size()}, {"scenarioNames",names}, {"scope",integrity.toVariantMap()}};
}
}

QVariantMap SettingsService::loadScenarioBook() const
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    auto result = loadScenarioStorage(project).toVariantMap();
    if (result.value("ok").toBool()) {
        auto doc = result.value("document").toMap();
        result["binding"] = bookBinding(QJsonObject::fromVariantMap(doc), project);
        doc.remove("scope");
        result["document"] = doc;
    }
    return result;
}

QVariantMap SettingsService::saveScenarioBook(const QVariantMap &document, bool adopt) const
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto id = project["projectId"].toString(), path = scenarioBookPath(project);
    QLockFile lock(path + ".lock");
    if (!lock.tryLock(0)) return handoffError(QStringLiteral("另一个操作正在保存工况，或存档不可写"));
    const auto existing = loadScenarioStorage(project);
    if (!existing["ok"].toBool()) return handoffError(existing["error"].toString());
    const auto state = bookBinding(existing["document"].toObject(), project);
    auto book = QJsonObject::fromVariantMap(document);
    book["scope"] = ProjectHandoff::scope(project);
    if (state == "legacy" || state == "stale") {
        if (!adopt) return handoffError(QStringLiteral("本机工况未登记到当前工程版本，请核对后选择绑定并保存"));
        const auto error = ProjectHandoff::checkScenarios(project, book);
        if (!error.isEmpty()) return handoffError(error);
    }
    const auto error = ScenarioBook::save(path, book, id);
    if (!error.isEmpty()) return handoffError(error);
    return {{"ok", true}, {"binding", "current"}};
}

bool SettingsService::projectFormDirty(const QVariantMap &form) const
{
    auto active = QJsonObject::fromVariantMap(activeOfflineProject()), draft = QJsonObject::fromVariantMap(form);
    // This editor does not own the graph. Normalize empty receive maps.
    auto normalize = [](QJsonObject &p) {
        p.remove("workflow");
        if (p["rxMap"].isArray() && p["rxMap"].toArray().isEmpty()) p.remove("rxMap");
    };
    normalize(active);
    normalize(draft);
    return active != draft;
}

QStringList SettingsService::handoffDrafts() const
{
    QStringList areas;
    if (uiDraft("project").value("dirty").toBool()) areas.append(QStringLiteral("工程参数"));
    if (scenarioContext().value("graphDraftPending").toBool()) areas.append(QStringLiteral("流程图"));
    const auto draft = uiDraft("scenarios"), book = draft.value("book").toMap();
    if (book.value("projectId") == activeOfflineProject().value("projectId") &&
        (draft.value("dirty").toBool() || draft.value("editing").toBool()))
        areas.append(QStringLiteral("验收工况"));
    return areas;
}

QVariantMap SettingsService::handoffExportData() const
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    if (const auto reason = OfflineProject::error(project); !reason.isEmpty()) return handoffError(reason);
    const auto saved = loadScenarioStorage(project);
    if (!saved["ok"].toBool()) return handoffError(saved["error"].toString());
    const auto book = saved["document"].toObject();
    auto result = handoffSummary(project, book);
    const auto drafts = handoffDrafts();
    const auto binding = bookBinding(book, project);
    QString error;
    if (!drafts.isEmpty()) error = QStringLiteral("请先应用或保存尚未处理的内容：%1").arg(drafts.join(QStringLiteral("、")));
    else if (binding == "stale" || binding == "legacy")
        error = QStringLiteral("本机工况未证明属于当前版本。请在验收工况页核对后，明确绑定到当前版本并保存");
    else error = ProjectHandoff::checkScenarios(project, book);
    result["ok"] = error.isEmpty();
    result["error"] = error;
    if (error.isEmpty()) result["document"] = ProjectHandoff::encode(project, book).toVariantMap();
    return result;
}

QVariantMap SettingsService::projectHandoffStatus() const
{
    auto info = handoffExportData();
    info.remove("document");
    return info;
}

QVariantMap SettingsService::exportProjectHandoff(const QUrl &url) const
{
    const auto data = handoffExportData();
    if (!data.value("ok").toBool()) return data;
    const auto path = allowedLocalPath(url);
    if (path.isEmpty() || !path.endsWith(".fshandoff", Qt::CaseInsensitive))
        return handoffError(QStringLiteral("请选择本机的 .fshandoff 交接包路径"));
    const auto error = ProjectHandoff::write(path, QJsonObject::fromVariantMap(data.value("document").toMap()));
    if (!error.isEmpty()) return handoffError(error);
    auto result = data;
    result.remove("document");
    return result;
}

QString SettingsService::handoffConflict(const QJsonObject &project, const QJsonObject &book, bool *sameStored) const
{
    *sameStored = false;
    const auto drafts = handoffDrafts();
    if (!drafts.isEmpty()) return QStringLiteral("先保留或处理当前编辑，再导入：%1").arg(drafts.join(QStringLiteral("、")));
    const auto current = QJsonObject::fromVariantMap(activeOfflineProject());
    if (current["projectId"] == project["projectId"] && current != project)
        return QStringLiteral("当前打开了同标识的不同工程版本，不能覆盖");
    const auto stored = loadScenarioStorage(project);
    if (!stored["ok"].toBool()) return QStringLiteral("现有本机工况无法读取，未覆盖：%1").arg(stored["error"].toString());
    const auto local = stored["document"].toObject();
    if (bookBinding(local, project) == "empty") return {}; // No local definitions, history or known owner to replace.
    if (local["scope"] != book["scope"] || local["cases"] != book["cases"])
        return QStringLiteral("本机有同标识的其他工程版本或不同工况，未覆盖或合并");
    *sameStored = true;
    return {};
}

QVariantMap SettingsService::inspectProjectHandoff(const QUrl &url)
{
    m_handoffCheck.reset();
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    const auto path = allowedLocalPath(url);
    if (path.isEmpty()) return handoffError(QStringLiteral("请选择本地交接包"));
    const auto bundle = ProjectHandoff::read(path);
    if (!bundle.error.isEmpty()) return handoffError(bundle.error);

    bool same = false;
    const auto conflict = handoffConflict(bundle.project, bundle.book, &same);
    const auto active = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto token = QUuid::createUuid().toString(QUuid::WithoutBraces);
    m_handoffCheck = HandoffCheck{token, path, bundle.fileSha256, ScenarioBook::digest(active)};
    auto result = handoffSummary(bundle.project, bundle.book);
    result["ok"] = true;
    result["canImport"] = conflict.isEmpty();
    result["conflict"] = conflict;
    result["sameStored"] = same;
    result["token"] = token;
    result["fileName"] = QFileInfo(path).fileName();
    result["sourcePath"] = path;
    return result;
}

QVariantMap SettingsService::importProjectHandoff(const QString &token)
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    if (!m_handoffCheck || m_handoffCheck->token != token)
        return handoffError(QStringLiteral("没有有效的检查记录，请重新检查交接包"));
    const auto check = *m_handoffCheck;
    m_handoffCheck.reset();
    if (check.activeSha256 != ScenarioBook::digest(QJsonObject::fromVariantMap(activeOfflineProject())))
        return handoffError(QStringLiteral("检查后当前工程已变化，请重新检查交接包"));
    const auto bundle = ProjectHandoff::read(check.path);
    if (!bundle.error.isEmpty() || bundle.fileSha256 != check.fileSha256)
        return handoffError(QStringLiteral("检查后的文件已变更或无法读取，请重新检查；当前工程未改动"));
    const auto id = bundle.project["projectId"].toString(), path = scenarioBookPath(bundle.project);
    QLockFile lock(path + ".lock");
    if (!lock.tryLock(0)) return handoffError(QStringLiteral("工况存档正忙或不可写，当前工程未改动"));
    bool same = false;
    const auto conflict = handoffConflict(bundle.project, bundle.book, &same);
    if (!conflict.isEmpty()) return handoffError(conflict);
    if (!same) {
        const auto error = ScenarioBook::save(path, bundle.book, id);
        if (!error.isEmpty()) return handoffError(error + QStringLiteral("；当前工程未改动"));
    }
    // Published in memory only after the one atomic disk update, with no second
    // fallible file write. The original package remains the reopenable project.
    const auto revision = bundle.project == m_activeProject ? m_scenarioRevision : QString();
    publishProject(bundle.project, {}, revision);
    auto result = handoffSummary(bundle.project, bundle.book);
    result["ok"] = true;
    result["sameStored"] = same;
    return result;
}

QVariantMap SettingsService::previewInputMigration(const QString &input, const QString &nextId, const QString &nextPhysical)
{
    m_inputMigrationCheck.reset();
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    auto source = handoffExportData();
    if (!source["ok"].toBool()) return handoffError(source["error"].toString());
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto stored = loadScenarioStorage(project);
    if (!stored["ok"].toBool()) return handoffError(stored["error"].toString());
    const auto book = stored["document"].toObject();
    if (const auto binding = bookBinding(book, project); binding != "empty" && binding != "current")
        return handoffError(QStringLiteral("请先核对并绑定当前工程版本的工况"));
    const auto plan = InputMigration::plan(project, book, input, nextId, nextPhysical);
    if (!plan.error.isEmpty()) return handoffError(plan.error);

    const auto token = QUuid::createUuid().toString(QUuid::WithoutBraces);
    m_inputMigrationCheck = InputMigrationCheck{token, ScenarioBook::digest(project), ScenarioBook::digest(book),
                                                m_scenarioRevision, input, nextId, nextPhysical};
    auto result = handoffSummary(plan.project, plan.book);
    result["ok"] = true;
    result["token"] = token;
    result["impacts"] = plan.impacts.toVariantList();
    result["fromProjectSha256"] = m_inputMigrationCheck->projectSha256;
    return result;
}

QVariantMap SettingsService::commitInputMigration(const QString &token)
{
    if (!unlocked() || !m_inputMigrationCheck || token != m_inputMigrationCheck->token)
        return handoffError(QStringLiteral("没有有效的迁移预览，请重新检查"));
    const auto reviewed = *m_inputMigrationCheck;
    m_inputMigrationCheck.reset();
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    if (m_scenarioRevision != reviewed.revision || ScenarioBook::digest(project) != reviewed.projectSha256)
        return handoffError(QStringLiteral("源工程已经变化，请重新检查"));
    const auto drafts = handoffDrafts();
    if (!drafts.isEmpty())
        return handoffError(QStringLiteral("还有未处理的编辑：%1，源工程未改动").arg(drafts.join(QStringLiteral("、"))));

    QLockFile storeLock(QDir(m_storageDir).filePath(QStringLiteral("input-migration-store.lock")));
    QLockFile sourceLock(scenarioBookPath(project) + ".lock");
    if (!storeLock.tryLock(0) || !sourceLock.tryLock(0))
        return handoffError(QStringLiteral("迁移存档正忙或不可写，源工程未改动"));
    const auto original = loadScenarioStorage(project);
    if (!original["ok"].toBool()) return handoffError(original["error"].toString());
    const auto book = original["document"].toObject();
    if (ScenarioBook::digest(book) != reviewed.bookSha256)
        return handoffError(QStringLiteral("预览后源工况或报告已变化，请重新检查；源工程未改动"));
    const auto plan = InputMigration::plan(project, book, reviewed.input, reviewed.nextId, reviewed.nextPhysical);
    if (!plan.error.isEmpty()) return handoffError(plan.error);
    const auto document = InputMigration::checkpoint(project, book, plan, reviewed.input, reviewed.nextId, reviewed.nextPhysical);
    const auto target = inputMigrationPath(token);
    const auto directory = QFileInfo(target).absolutePath();
    if (!QDir(m_storageDir).mkpath(QStringLiteral("input-migrations")) || QFileInfo(directory).isSymLink())
        return handoffError(QStringLiteral("无法创建本机迁移存档目录，源工程未改动"));
    const auto error = InputMigration::save(target, document);
    if (!error.isEmpty()) return handoffError(error);
    // Both intact snapshots are now durable. Original project/legacy book
    // are never replaced; the active version gets a fresh scenario namespace.
    publishProject(plan.project, {}, token + "-after");
    return {{"ok", true}, {"token", token}};
}

void SettingsService::cancelInputMigration()
{
    m_inputMigrationCheck.reset();
}

QString SettingsService::activeInputMigrationVersion() const
{
    if (!unlocked()) return {};
    return m_scenarioRevision;
}

bool SettingsService::exactInputMigrationVersion() const
{
    return !activeInputMigrationVersion().isEmpty() && m_scenarioRevisionProjectSha == ScenarioBook::digest(m_activeProject);
}

QVariantList SettingsService::inputMigrationHistory() const
{
    QVariantList history;
    if (!unlocked()) return history;
    const auto files = QDir(QDir(m_storageDir).filePath(QStringLiteral("input-migrations"))).entryList({"input-migration-*.fsmigration"}, QDir::Files | QDir::NoSymLinks, QDir::Time);
    constexpr qsizetype visibleLimit = 24;
    for (qsizetype index = 0; index < files.size() && index < visibleLimit; ++index) {
        const auto token = files.at(index).mid(16, 36);
        if (!InputMigration::validToken(token)) continue;
        // The list exposes stable IDs. Opening validates the exact file and
        // both snapshots again; invalid files never open even if listed.
        const auto item = InputMigration::read(inputMigrationPath(token));
        if (!item.error.isEmpty()) continue;
        const auto fromId = item.selection["input"].toString();
        QString oldPhysical;
        for (const auto &entry : item.before["workflow"].toObject()["inputs"].toArray()) {
            if (entry.toObject()["id"] == fromId) oldPhysical = entry.toObject()["physical"].toString();
        }
        history.append(QVariantMap{{"token",token},{"utc",item.utc},{"name",item.before["name"].toString()},
            {"fromId",fromId},{"fromPhysical",oldPhysical},{"toId",item.selection["nextId"].toString()},
            {"toPhysical",item.selection["nextPhysical"].toString()},
            {"beforeSha256",ScenarioBook::digest(item.before)},{"afterSha256",ScenarioBook::digest(item.after)}});
    }
    return history;
}

QVariantMap SettingsService::reopenInputMigration(const QString &token, bool before)
{
    if (!unlocked() || !InputMigration::validToken(token))
        return handoffError(QStringLiteral("需要选择有效的本机迁移记录"));
    const auto drafts = handoffDrafts();
    if (!drafts.isEmpty())
        return handoffError(QStringLiteral("请先处理未保存的内容：%1").arg(drafts.join(QStringLiteral("、"))));
    const auto item = InputMigration::read(inputMigrationPath(token));
    if (!item.error.isEmpty()) return handoffError(item.error);
    publishProject(before ? item.before : item.after, {}, token + (before ? "-before" : "-after"));
    return {{"ok", true}};
}

QVariantMap SettingsService::handoffReviewState() const
{
    return unlocked() ? m_handoffReview.state() : QVariantMap{};
}
void SettingsService::chooseHandoffReviewFile(int side,const QUrl &url)
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.choose(side,url);
}
void SettingsService::clearHandoffReviewFile(int side,bool cancelled)
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.clear(side,cancelled);
}
void SettingsService::compareHandoffReviewFiles()
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.compare();
}
void SettingsService::selectHandoffReplayCase(const QString &leftCaseId)
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.selectReplayCase(leftCaseId);
}
void SettingsService::replayHandoffReviewCases()
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.replay();
}
QVariantMap SettingsService::saveHandoffReplayReceipt(const QUrl &url)
{
    if (!unlocked() || m_currentPage!="project-review") return handoffError(QStringLiteral("请在版本比对页保存凭条"));
    return m_handoffReview.saveReceipt(url);
}
void SettingsService::openHandoffReplayReceipt(const QUrl &url)
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.openReceipt(url);
}
void SettingsService::clearHandoffReplayReceipt()
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.clearReceipt();
}
void SettingsService::verifyHandoffReplayReceipt()
{
    if (unlocked() && m_currentPage=="project-review") m_handoffReview.verifyReceipt();
}
void SettingsService::cancelProjectHandoff()
{
    m_handoffCheck.reset();
}

QVariantMap SettingsService::inspectProjectHandoffCopy(const QUrl &url)
{
    m_handoffCopyCheck.reset();
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    const auto path = allowedLocalPath(url);
    if (path.isEmpty() || !path.endsWith(".fshandoff", Qt::CaseInsensitive))
        return handoffError(QStringLiteral("请选择本地 .fshandoff 源交接包"));
    const auto bundle = ProjectHandoff::read(path);
    if (!bundle.error.isEmpty()) return handoffError(bundle.error);

    const auto token = QUuid::createUuid().toString(QUuid::WithoutBraces);
    m_handoffCopyCheck = HandoffCopyCheck{token, path, bundle.fileSha256};
    auto result = handoffSummary(bundle.project, bundle.book);
    result["ok"] = true;
    result["token"] = token;
    result["sourcePath"] = QDir::toNativeSeparators(path);
    result["fileSha256"] = QString::fromLatin1(bundle.fileSha256.toHex());
    return result;
}

QVariantMap SettingsService::inspectProjectHandoffCopyDestination(const QUrl &url) const
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    QString error;
    const auto path = ProjectHandoff::newDestination(allowedLocalPath(url), &error);
    if (path.isEmpty()) return handoffError(error);
    return {{"ok", true}, {"url", QUrl::fromLocalFile(path)}, {"path", QDir::toNativeSeparators(path)}};
}

QString SettingsService::localProjectIdConflict(const QString &id, bool includeHistory) const
{
    if (id == activeOfflineProject().value("projectId").toString() || id == OfflineProject::defaults()["projectId"].toString())
        return QStringLiteral("新标识与当前工程或本机默认工程冲突");
    const auto draft = uiDraft("project").value("values").toList();
    if (!draft.isEmpty() && draft.first().toString() == id)
        return QStringLiteral("新标识已用于当前未保存的工程草稿");
    const auto cases = uiDraft("scenarios").value("book").toMap();
    if (cases.value("projectId").toString() == id)
        return QStringLiteral("新标识已用于当前工况草稿");
    const auto sidecar = QFileInfo(scenarioBookPath(QJsonObject{{"projectId", id}}));
    if (sidecar.exists() || sidecar.isSymLink())
        return QStringLiteral("本机已有这个标识的工况文件，未覆盖或合并");
    // Input migration can preserve a project's identity in a different
    // namespace. Read validated saved checkpoints; never write their records.
    if (!includeHistory) return {};
    const auto dir = QDir(QDir(m_storageDir).filePath(QStringLiteral("input-migrations")));
    const auto names = dir.entryList({"input-migration-*.fsmigration"}, QDir::Files | QDir::NoSymLinks, QDir::Name);
    constexpr qsizetype inspectionLimit = 128;
    if (names.size() > inspectionLimit)
        return QStringLiteral("本机迁移记录过多，不能可靠排除标识冲突；请在新的本机工作空间另存");
    constexpr qint64 historyByteLimit = 8 * 1024 * 1024;
    qint64 inspectedBytes = 0;
    for (const auto &name : names) {
        if (!InputMigration::validToken(name.mid(16, 36))) continue;
        const auto path = dir.filePath(name);
        const auto size = QFileInfo(path).size();
        if (size < 0 || size > historyByteLimit - inspectedBytes)
            return QStringLiteral("本机迁移记录过大，无法完整排查标识冲突；请在新的本机工作空间另存");
        inspectedBytes += size;
        const auto record = InputMigration::read(path);
        if (record.error.isEmpty() && (record.before["projectId"] == id || record.after["projectId"] == id))
            return QStringLiteral("本机迁移记录已有这个工程标识");
    }
    return {};
}

QVariantMap SettingsService::saveProjectHandoffCopy(const QString &token, const QString &newId, const QString &newName, const QUrl &target)
{
    if (!unlocked()) return handoffError(QStringLiteral("请先解锁工作台"));
    if (!m_handoffCopyCheck || m_handoffCopyCheck->token != token)
        return handoffError(QStringLiteral("请重新检查源交接包"));
    const auto check = *m_handoffCopyCheck;
    const auto changedMessage = QStringLiteral("检查后源交接包已变更或无法读取，请重新检查；未创建新文件");
    const auto unchanged = [&](const ProjectHandoff::Bundle &bundle) {
        return bundle.error.isEmpty() && bundle.fileSha256 == check.fileSha256;
    };
    const auto invalidate = [&]() -> QVariantMap {
        m_handoffCopyCheck.reset();
        return {{"ok", false}, {"sourceChanged", true}, {"error", changedMessage}};
    };
    const auto bundle = ProjectHandoff::read(check.path);
    if (!unchanged(bundle)) return invalidate();
    QString error;
    const auto document = ProjectHandoff::copyDocument(bundle, newId, newName, &error);
    if (!error.isEmpty()) return handoffError(error);
    error = localProjectIdConflict(newId, false);
    if (!error.isEmpty()) return handoffError(error);
    const auto path = allowedLocalPath(target);
    bool sourceChanged = false;
    error = ProjectHandoff::writeNew(path, document, [&]() {
        const auto conflict = localProjectIdConflict(newId, true);
        if (!conflict.isEmpty()) return conflict;
        sourceChanged = !unchanged(ProjectHandoff::read(check.path));
        return sourceChanged ? changedMessage : QString();
    });
    if (sourceChanged) return invalidate();
    if (!error.isEmpty()) return handoffError(error);

    m_handoffCopyCheck.reset();
    return {{"ok", true}, {"path", QDir::toNativeSeparators(path)}, {"projectId", newId},
            {"projectName", document["project"].toObject()["name"].toString()},
            {"scenarioCount", document["scenarios"].toObject()["cases"].toArray().size()}};
}

void SettingsService::cancelProjectHandoffCopy()
{
    m_handoffCopyCheck.reset();
}

QVariantMap SettingsService::runScenarioBook(const QVariantMap &document, const QString &caseId) const
{
    if (!unlocked()) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto id = project["projectId"].toString();
    const auto book = QJsonObject::fromVariantMap(document);
    const auto error = ScenarioBook::validate(book, id);
    if (!error.isEmpty()) return {{"ok", false}, {"error", error}};
    const auto context = scenarioContext();
    if (context.value("graphDraftPending").toBool())
        return {{"ok", false}, {"error", QStringLiteral("有未应用的流程草稿；请先应用或撤销，再运行工况")}};
    const auto graph = QJsonObject::fromVariantMap(context.value("graph").toMap());
    const auto cases = book["cases"].toArray();
    QVariantMap reports;
    for (const auto &item : cases) {
        const auto c = item.toObject();
        const auto key = c["id"].toString();
        if (caseId.isEmpty() || key == caseId) reports[key] = ScenarioBook::evaluate(project, graph, c).toVariantMap();
    }
    if (reports.isEmpty()) return {{"ok", false}, {"error", QStringLiteral("没有选定可运行的工况")}};
    return {{"ok", true}, {"reports", reports}};
}

QVariantMap SettingsService::inspectScenarioScan(const QVariantMap &document, const QString &caseId, const QString &timeText) const
{
    const auto unavailable = [](const QString &error) {
        return QVariantMap{{"ok", false}, {"status", QStringLiteral("unavailable")}, {"error", error}};
    };
    if (!unlocked()) return unavailable(QStringLiteral("请先解锁工作台"));
    const auto context = scenarioContext();
    if (context.value("graphDraftPending").toBool())
        return unavailable(QStringLiteral("有未应用的流程草稿；请先应用或撤销，再查看逐拍状态"));
    static const QRegularExpression wholeMs(QStringLiteral("\\A[0-9]{1,8}\\z"));
    if (!wholeMs.match(timeText).hasMatch())
        return unavailable(QStringLiteral("请输入整数毫秒，不自动换算或对齐"));
    const auto project = QJsonObject::fromVariantMap(activeOfflineProject());
    const auto book = QJsonObject::fromVariantMap(document);
    const auto error = ScenarioBook::validate(book, project["projectId"].toString());
    if (!error.isEmpty()) return unavailable(error);
    const auto graph = QJsonObject::fromVariantMap(context.value("graph").toMap());
    for (const auto &item : book["cases"].toArray()) {
        const auto scenario = item.toObject();
        if (scenario["id"] == caseId)
            return ScenarioBook::inspectScan(project, graph, scenario, timeText.toInt()).toVariantMap();
    }
    return unavailable(QStringLiteral("没有选定可查看的工况"));
}

QVariantMap SettingsService::simulateGraph(const QVariantMap &graph,const QVariantList &samples,int endMs) const
{
    if(!pageAvailable(QStringLiteral("workflow")))return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    return GraphPreview::replay(QJsonObject::fromVariantMap(graph),QJsonArray::fromVariantList(samples),endMs).toVariantMap();
}
QVariantMap SettingsService::graphValidation(const QVariantMap &graph) const
{
    if(!pageAvailable(QStringLiteral("workflow")))return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    const auto at=GraphPreview::error(QJsonObject::fromVariantMap(graph));return {{"ok",at.isEmpty()},{"location",at}};
}
QVariantMap SettingsService::graphConnectionPorts(const QVariantMap &graph, const QString &group,
                                                 const QString &id) const
{
    if (!pageAvailable(QStringLiteral("graph-designer")))
        return {{"ok", false}, {"error", QStringLiteral("workbench-locked")}};
    return GraphConnection::inspect(QJsonObject::fromVariantMap(graph), group, id).toVariantMap();
}

QVariantMap SettingsService::replaceGraphConnection(const QVariantMap &graph, const QString &group,
                                                    const QString &id, const QString &port,
                                                    const QString &oldSource, const QString &newSource) const
{
    if (!pageAvailable(QStringLiteral("graph-designer")))
        return {{"ok", false}, {"error", QStringLiteral("workbench-locked")}};
    return GraphConnection::replace(QJsonObject::fromVariantMap(graph), group, id, port, oldSource, newSource)
        .toVariantMap();
}

QVariantMap SettingsService::simulateWorkflow(const QVariantMap &draft, const QVariantList &samples) const
{
    if (!pageAvailable(QStringLiteral("workflow")))
        return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    return WorkflowPreview::replay(QJsonObject::fromVariantMap(draft),
                                  QJsonArray::fromVariantList(samples)).toVariantMap();
}

QVariantMap SettingsService::exportWorkflowJournal(const QUrl &url, const QVariantMap &draft,
                                                   const QVariantList &samples) const
{
    const QString path = QDir::fromNativeSeparators(url.toLocalFile());
    if (!url.isLocalFile() || !url.host().isEmpty() || !QDir::isAbsolutePath(path) || path.startsWith("//"))
        return {{"ok", false}, {"error", QStringLiteral("无法写入文件，请检查路径权限。")}};
    const auto result = simulateWorkflow(draft, samples);
    if (!result.value("ok").toBool()) return result;
    QString reason;
    if (!writeJsonFile(path, QJsonObject::fromVariantMap(result.value("journal").toMap()), &reason))
        return {{"ok", false}, {"error", reason}};
    return {{"ok", true}};
}

QVariantMap SettingsService::savedSimulationJournal(bool previous) const{
    if(!unlocked())return {{"ok",false},{"error",QStringLiteral("请先解锁工作台")}};
    auto r=SimulationJournal::read(QDir(m_storageDir).filePath(previous?"virtual-previous.simlog.json":"virtual-session.simlog.json"));
    if(r["ok"].toBool())r["origin"]=previous?QStringLiteral("上一模拟会话"):QStringLiteral("最近一次模拟会话");return r;
}

QVariantMap SettingsService::exampleSimulationJournal() const
{
    if (!pageAvailable(QStringLiteral("logs"))) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    auto result = SimulationJournal::read(QStringLiteral(":/qt/qml/FireSystem/UI/examples/sample.simlog.json"));
    result.insert("origin", QStringLiteral("sample.simlog.json"));
    return result;
}

QVariantMap SettingsService::openSimulationJournal(const QUrl &url) const
{
    if (!pageAvailable(QStringLiteral("logs"))) return {{"ok", false}, {"error", QStringLiteral("请先解锁工作台")}};
    const QString path = QDir::fromNativeSeparators(url.toLocalFile());
    if (!url.isLocalFile() || !url.host().isEmpty() || !QDir::isAbsolutePath(path) || path.startsWith("//"))
        return {{"ok", false}, {"error", QStringLiteral("无法读取文件，请重新选择本地文件。")}};
    auto result = SimulationJournal::read(path);
    result.insert("origin", QFileInfo(path).fileName());
    return result;
}

bool SettingsService::pageAvailable(const QString &page) const
{
    if (!isKnownPage(page)) {
        return false;
    }
    if (unlocked()) {
        return true;
    }
    return page == QLatin1String("help")
        || page == QLatin1String("login")
        || page == QLatin1String("settings")
        || page == QLatin1String("settings-accounts")
        || page == QLatin1String("settings-license")
        || page == QLatin1String("settings-general")
        || page == QLatin1String("settings-about");
}

QString SettingsService::accessLanding() const
{
    return licensed() ? QStringLiteral("login") : QStringLiteral("settings-license");
}

void SettingsService::navigateTo(const QString &page)
{
    QString target = page;
    if (!isKnownPage(target)) {
        target = QStringLiteral("settings");
    }
    if (!pageAvailable(target)) {
        target = accessLanding();
        emitError(licensed() ? QStringLiteral("请先登录") : QStringLiteral("请激活模拟许可"));
    }
    if (target != m_currentPage) {
        if (m_currentPage=="project-review") m_handoffReview.reset();
        m_pendingSettings.reset();
        m_currentPage = target;
    }
    emit stateChanged();
}

void SettingsService::refreshAccessAndClearTransients()
{
    m_handoffReview.reset();
    m_handoffCheck.reset();
    m_handoffCopyCheck.reset();
    m_inputMigrationCheck.reset();
    m_scenarioRevision.clear();
    m_scenarioRevisionProjectSha.clear();
    m_scenarioInheritedBook = {};
    m_virtualBench.close();m_registeredTools.reset();emit virtualBenchChanged();
    ++m_draftEpoch;m_uiDrafts.clear();m_activeProject = {};
    emit offlineProjectChanged();
    m_pendingSettings.reset();
    m_accountSearchQuery.clear();
    m_issuedLicenseReq.reset();
    m_issuedLicenseError.clear();
    m_issuedRecoveryReq.reset();
    m_issuedRecoveryError.clear();
    if (!unlocked() && !pageAvailable(m_currentPage)) {
        m_currentPage = accessLanding();
    }
    emit stateChanged();
}

void SettingsService::emitError(const QString &zhError)
{
    m_lastError = m_i18n.tr(zhError);
    emit toastRequested(m_lastError, QStringLiteral("error"));
}

void SettingsService::emitSuccess(const QString &zhMsg)
{
    m_lastError.clear();
    emit toastRequested(m_i18n.tr(zhMsg), QStringLiteral("success"));
}

QString SettingsService::signIn(const QString &id, const QString &password)
{
    QString err;
    if (!m_accounts.login(id.trimmed(), password, &err)) {
        m_lastError = m_i18n.tr(err);
        emit stateChanged();
        return m_lastError;
    }
    m_lastError.clear();
    const auto actor = m_accounts.current();
    refreshAccessAndClearTransients();
    if (!licensed()) {
        m_currentPage = QStringLiteral("settings-license");
    } else if (actor.has_value() && actor->role == QLatin1String("admin")) {
        m_currentPage = QStringLiteral("settings-accounts");
    } else {
        m_currentPage = QStringLiteral("settings");
    }
    emit stateChanged();
    return {};
}

void SettingsService::signOut()
{
    m_accounts.logout();
    refreshAccessAndClearTransients();
    m_currentPage = QStringLiteral("login");
    emit stateChanged();
}

bool SettingsService::saveAccount(const QString &originalId,
                                  const QString &id,
                                  const QString &role,
                                  bool enabled,
                                  bool hasPassword,
                                  const QString &password)
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    QString err;
    if (!m_accounts.save(originalId, id.trimmed(), role, enabled, hasPassword, password, &err)) {
        emitError(err);
        emit stateChanged();
        return false;
    }
    emitSuccess(QStringLiteral("账号已保存"));
    emit stateChanged();
    return true;
}

bool SettingsService::changeOwnPassword(const QString &oldPassword,
                                        const QString &newPassword,
                                        const QString &confirmPassword)
{
    if (newPassword != confirmPassword) {
        emitError(QStringLiteral("两次输入的密码不一致"));
        return false;
    }
    QString err;
    if (!m_accounts.changePassword(oldPassword, newPassword, &err)) {
        emitError(err);
        emit stateChanged();
        return false;
    }
    emitSuccess(QStringLiteral("密码已更新"));
    emit stateChanged();
    return true;
}

bool SettingsService::deleteAccount(const QString &id)
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    QString err;
    if (!m_accounts.remove(id, &err)) {
        emitError(err);
        emit stateChanged();
        return false;
    }
    emitSuccess(QStringLiteral("账号已删除"));
    emit stateChanged();
    return true;
}

QString SettingsService::resolveLocalPath(const QString &fileUrlOrPath)
{
    if (fileUrlOrPath.isEmpty()) {
        return {};
    }
    const QUrl url(fileUrlOrPath);
    if (url.isValid() && url.isLocalFile()) {
        return url.toLocalFile();
    }
    return fileUrlOrPath;
}

std::optional<QJsonObject> SettingsService::readJsonFile(const QString &fileUrlOrPath, QString *errorOut) const
{
    const QString path = resolveLocalPath(fileUrlOrPath);
    QFile file(path);
    if (!file.exists() || !file.open(QIODevice::ReadOnly)) {
        if (errorOut) *errorOut = QStringLiteral("无法读取文件，请重新选择本地文件。");
        return std::nullopt;
    }
    if (file.size() > kMaxJsonImportBytes) {
        if (errorOut) *errorOut = QStringLiteral("请选择小于 256 KB 的演示 JSON 文件");
        return std::nullopt;
    }
    const QByteArray bytes = file.read(kMaxJsonImportBytes + 1);
    if (bytes.size() > kMaxJsonImportBytes) {
        if (errorOut) *errorOut = QStringLiteral("请选择小于 256 KB 的演示 JSON 文件");
        return std::nullopt;
    }
    QJsonParseError err;
    const QJsonDocument doc = QJsonDocument::fromJson(bytes, &err);
    if (err.error != QJsonParseError::NoError || !doc.isObject()) {
        if (errorOut) *errorOut = QStringLiteral("文件不是有效的 JSON");
        return std::nullopt;
    }
    return doc.object();
}

bool SettingsService::writeJsonFile(const QString &fileUrlOrPath, const QJsonObject &obj, QString *errorOut) const
{
    const QString path = resolveLocalPath(fileUrlOrPath);
    if (path.isEmpty()) {
        if (errorOut) *errorOut = QStringLiteral("无法写入文件，请检查路径权限。");
        return false;
    }
    QDir().mkpath(QFileInfo(path).absolutePath());
    QSaveFile saveFile(path);
    if (!saveFile.open(QIODevice::WriteOnly)) {
        if (errorOut) *errorOut = QStringLiteral("无法写入文件，请检查路径权限。");
        return false;
    }
    const auto bytes=QJsonDocument(obj).toJson(QJsonDocument::Compact);
    if(saveFile.write(bytes)!=bytes.size()){saveFile.cancelWriting();if(errorOut)*errorOut=QStringLiteral("无法完整写入文件");return false;}
    if (!saveFile.commit()) {
        if (errorOut) *errorOut = QStringLiteral("无法写入文件，请检查路径权限。");
        return false;
    }
    return true;
}

bool SettingsService::exportLicenseRequestToFile(const QString &fileUrlOrPath)
{
    QString err;
    const auto req = m_files.exportRequest(QStringLiteral("license"), &err);
    if (!req.has_value()) {
        emitError(err);
        return false;
    }
    if (!writeJsonFile(fileUrlOrPath, *req, &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("导出许可请求"));
    emit stateChanged();
    return true;
}

bool SettingsService::importLicenseFromFile(const QString &fileUrlOrPath)
{
    QString err;
    const auto obj = readJsonFile(fileUrlOrPath, &err);
    if (!obj.has_value()) {
        emitError(err);
        return false;
    }
    if (!m_files.apply(QStringLiteral("license"), *obj, &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("工作站许可已启用"));
    refreshAccessAndClearTransients();
    return true;
}

bool SettingsService::clearLicense()
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    QString err;
    if (!m_files.clearLicense(&err)) {
        emitError(err);
        return false;
    }
    emitError(QStringLiteral("许可已失效"));
    refreshAccessAndClearTransients();
    return true;
}

bool SettingsService::importLicenseRequestForIssue(const QString &fileUrlOrPath)
{
    if (!canIssue()) {
        emitError(QStringLiteral("需要调试员权限"));
        return false;
    }
    m_issuedLicenseReq.reset();
    m_issuedLicenseError.clear();
    QString err;
    const auto obj = readJsonFile(fileUrlOrPath, &err);
    if (!obj.has_value()) {
        m_issuedLicenseError = m_i18n.tr(err);
        emit stateChanged();
        return false;
    }
    const auto checked = m_files.checkRequest(QStringLiteral("license"), *obj, &err);
    if (!checked.has_value()) {
        m_issuedLicenseError = m_i18n.tr(err);
        emit stateChanged();
        return false;
    }
    m_issuedLicenseReq = *checked;
    emit stateChanged();
    return true;
}

bool SettingsService::exportIssuedLicenseToFile(const QString &fileUrlOrPath,
                                                 const QString &mode,
                                                 int years,
                                                 const QString &notAfter)
{
    if (!canIssue() || !m_issuedLicenseReq.has_value()) {
        emitError(QStringLiteral("需要调试员权限"));
        return false;
    }
    QString err;
    const auto resp = m_files.issue(QStringLiteral("license"), *m_issuedLicenseReq, mode, years, notAfter, &err);
    if (!resp.has_value()) {
        m_issuedLicenseError = m_i18n.tr(err);
        emitError(err);
        emit stateChanged();
        return false;
    }
    if (!writeJsonFile(fileUrlOrPath, *resp, &err)) {
        emitError(err);
        return false;
    }
    m_issuedLicenseError.clear();
    emitSuccess(QStringLiteral("签发许可文件"));
    emit stateChanged();
    return true;
}

bool SettingsService::exportRecoveryRequestToFile(const QString &fileUrlOrPath)
{
    QString err;
    const auto req = m_files.exportRequest(QStringLiteral("recovery"), &err);
    if (!req.has_value()) {
        emitError(err);
        return false;
    }
    if (!writeJsonFile(fileUrlOrPath, *req, &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("导出账号恢复请求"));
    emit stateChanged();
    return true;
}

bool SettingsService::importRecoveryFromFile(const QString &fileUrlOrPath)
{
    QString err;
    const auto obj = readJsonFile(fileUrlOrPath, &err);
    if (!obj.has_value()) {
        emitError(err);
        return false;
    }
    if (!m_files.apply(QStringLiteral("recovery"), *obj, &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("恢复已完成，账号可重新登录"));
    emit stateChanged();
    return true;
}

bool SettingsService::importRecoveryRequestForIssue(const QString &fileUrlOrPath)
{
    if (!canIssue()) {
        emitError(QStringLiteral("需要调试员权限"));
        return false;
    }
    m_issuedRecoveryReq.reset();
    m_issuedRecoveryError.clear();
    QString err;
    const auto obj = readJsonFile(fileUrlOrPath, &err);
    if (!obj.has_value()) {
        m_issuedRecoveryError = m_i18n.tr(err);
        emit stateChanged();
        return false;
    }
    const auto checked = m_files.checkRequest(QStringLiteral("recovery"), *obj, &err);
    if (!checked.has_value()) {
        m_issuedRecoveryError = m_i18n.tr(err);
        emit stateChanged();
        return false;
    }
    m_issuedRecoveryReq = *checked;
    emit stateChanged();
    return true;
}

bool SettingsService::exportIssuedRecoveryToFile(const QString &fileUrlOrPath)
{
    if (!canIssue() || !m_issuedRecoveryReq.has_value()) {
        emitError(QStringLiteral("需要调试员权限"));
        return false;
    }
    QString err;
    const auto resp = m_files.issue(QStringLiteral("recovery"), *m_issuedRecoveryReq, QStringLiteral("years"), 1, QString(), &err);
    if (!resp.has_value()) {
        m_issuedRecoveryError = m_i18n.tr(err);
        emitError(err);
        emit stateChanged();
        return false;
    }
    if (!writeJsonFile(fileUrlOrPath, *resp, &err)) {
        emitError(err);
        return false;
    }
    m_issuedRecoveryError.clear();
    emitSuccess(QStringLiteral("签发恢复文件"));
    emit stateChanged();
    return true;
}

bool SettingsService::exportSettingsToFile(const QString &fileUrlOrPath)
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    QString err;
    const QJsonArray accounts = m_accounts.backup(&err);
    if (!err.isEmpty()) {
        emitError(err);
        return false;
    }
    const QJsonObject payload{
        {QStringLiteral("type"), QStringLiteral("firesystem.prototype.settings")},
        {QStringLiteral("version"), 1},
        {QStringLiteral("appearance"), QJsonObject{
            {QStringLiteral("lang"), m_i18n.lang()},
            {QStringLiteral("theme"), m_theme},
        }},
        {QStringLiteral("accounts"), accounts},
    };
    if (!writeJsonFile(fileUrlOrPath, payload, &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("已导出设置"));
    return true;
}

bool SettingsService::prepareSettingsImportFromFile(const QString &fileUrlOrPath)
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    m_pendingSettings.reset();
    QString err;
    const auto data = readJsonFile(fileUrlOrPath, &err);
    if (!data.has_value()) {
        emitError(err);
        emit stateChanged();
        return false;
    }

    const QString type = data->value(QStringLiteral("type")).toString();
    const int version = data->value(QStringLiteral("version")).toInt(-1);
    const bool legacy = (type == QLatin1String("firesystem.prototype.backup") && version == 2);

    PendingSettingsImport pending;
    if (!legacy) {
        if (type != QLatin1String("firesystem.prototype.settings") || version != 1 || !data->value(QStringLiteral("appearance")).isObject()) {
            emitError(QStringLiteral("请选择有效的设置文件。"));
            emit stateChanged();
            return false;
        }
        const QJsonObject appearance = data->value(QStringLiteral("appearance")).toObject();
        const QString importTheme = appearance.value(QStringLiteral("theme")).toString();
        const QString importLang = appearance.value(QStringLiteral("lang")).toString();
        if (!PreferencesManager::isSupportedTheme(importTheme) || !I18nCatalog::isSupportedLanguage(importLang)) {
            emitError(QStringLiteral("请选择有效的设置文件。"));
            emit stateChanged();
            return false;
        }
        pending.hasAppearance = true;
        pending.theme = importTheme;
        pending.lang = importLang;
    }

    if (!data->value(QStringLiteral("accounts")).isArray()) {
        emitError(QStringLiteral("账号备份无效或含受保护账号"));
        emit stateChanged();
        return false;
    }
    const QJsonArray accounts = data->value(QStringLiteral("accounts")).toArray();
    if (!AccountManager::validateBackup(accounts, &err)) {
        emitError(err);
        emit stateChanged();
        return false;
    }
    pending.accounts = accounts;
    m_pendingSettings = pending;
    emit stateChanged();
    return true;
}

bool SettingsService::confirmSettingsImport()
{
    if (!m_pendingSettings.has_value() || !canManage()) {
        return false;
    }
    const PendingSettingsImport imported = *m_pendingSettings;
    m_pendingSettings.reset();

    QString err;
    if (!m_accounts.restore(imported.accounts, &err)) {
        m_pendingSettings = imported;
        emitError(err);
        emit stateChanged();
        return false;
    }

    bool prefsSaved = true;
    if (imported.hasAppearance) {
        prefsSaved = m_prefs.save({imported.lang, imported.theme}, &err);
        if (prefsSaved) {
            m_i18n.setLang(imported.lang);
            m_theme = imported.theme;
        }
    }

    m_accounts.logout();
    refreshAccessAndClearTransients();
    m_currentPage = QStringLiteral("login");
    emit stateChanged();

    if (prefsSaved) {
        emitSuccess(QStringLiteral("设置已导入"));
    } else {
        emitError(QStringLiteral("账号已导入，但通用设置保存失败。"));
    }
    return true;
}

void SettingsService::cancelSettingsImport()
{
    if (!m_pendingSettings.has_value()) return;
    m_pendingSettings.reset();
    emit stateChanged();
}

bool SettingsService::recordTemplateReview()
{
    if (!canManage()) {
        emitError(QStringLiteral("需要账号管理权限"));
        return false;
    }
    QString err;
    if (!m_templates.recordReview(&err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("已记录模板复核"));
    emit stateChanged();
    return true;
}

bool SettingsService::exportTemplateReviewToFile(const QString &fileUrlOrPath)
{
    if (!unlocked()) {
        emitError(QStringLiteral("请先登录"));
        return false;
    }
    QString err;
    if (!writeJsonFile(fileUrlOrPath, m_templates.manifestJson(), &err)) {
        emitError(err);
        return false;
    }
    emitSuccess(QStringLiteral("已导出评审清单"));
    return true;
}

bool SettingsService::setLanguage(const QString &lang)
{
    if (!I18nCatalog::isSupportedLanguage(lang)) {
        emitError(QStringLiteral("无法保存通用设置。"));
        return false;
    }
    QString err;
    if (!m_prefs.save({lang, m_theme}, &err)) {
        emitError(err);
        return false;
    }
    m_i18n.setLang(lang);
    emit stateChanged();
    return true;
}

bool SettingsService::setTheme(const QString &theme)
{
    if (!PreferencesManager::isSupportedTheme(theme)) {
        emitError(QStringLiteral("无法保存通用设置。"));
        return false;
    }
    QString err;
    if (!m_prefs.save({m_i18n.lang(), theme}, &err)) {
        emitError(err);
        return false;
    }
    m_theme = theme;
    emit stateChanged();
    return true;
}

QString SettingsService::suggestedExportFileName(const QString &kind) const
{
    if (kind == QLatin1String("license-request")) {
        const QString id = licenseRequestId();
        return id.isEmpty()
            ? QStringLiteral("firesystem-license-request.json")
            : QStringLiteral("firesystem-license-request-%1.json").arg(id.left(8));
    }
    if (kind == QLatin1String("license")) {
        const QString id = m_issuedLicenseReq.has_value()
            ? m_issuedLicenseReq->value(QStringLiteral("id")).toString()
            : QString();
        return id.isEmpty()
            ? QStringLiteral("firesystem-license.json")
            : QStringLiteral("firesystem-license-%1.json").arg(id.left(8));
    }
    if (kind == QLatin1String("recovery-request")) {
        const QString id = recoveryRequestId();
        return id.isEmpty()
            ? QStringLiteral("firesystem-recovery-request.json")
            : QStringLiteral("firesystem-recovery-request-%1.json").arg(id.left(8));
    }
    if (kind == QLatin1String("recovery")) {
        const QString id = m_issuedRecoveryReq.has_value()
            ? m_issuedRecoveryReq->value(QStringLiteral("id")).toString()
            : QString();
        return id.isEmpty()
            ? QStringLiteral("firesystem-recovery.json")
            : QStringLiteral("firesystem-recovery-%1.json").arg(id.left(8));
    }
    if (kind == QLatin1String("settings")) {
        return QStringLiteral("firesystem-settings.json");
    }
    if (kind == QLatin1String("template-review")) {
        return QStringLiteral("template-review.json");
    }
    return QStringLiteral("export.json");
}

QUrl SettingsService::suggestedExportFileUrl(const QString &fileName) const
{
    QString dir = QStandardPaths::writableLocation(QStandardPaths::DocumentsLocation);
    if (dir.isEmpty()) {
        dir = QDir::homePath();
    }
    const QString cleanName = QFileInfo(fileName).fileName();
    return QUrl::fromLocalFile(QDir(dir).filePath(cleanName.isEmpty() ? QStringLiteral("export.json") : cleanName));
}

int SettingsService::maxUtcYearOffset() const
{
    return qMax(1, 9999 - QDateTime::currentDateTimeUtc().date().year());
}

QString SettingsService::todayUtcIso() const
{
    return QDateTime::currentDateTimeUtc().date().toString(Qt::ISODate);
}

} // namespace FireSystem
