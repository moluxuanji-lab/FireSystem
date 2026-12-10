pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import QtQuick.Layouts
import FluentUI
import "../components"

SectionCard {
    id: copy
    objectName: "handoffCopyPane"
    title: t("另存为新工程")
    glyph: "folder"
    property var service
    property var source: null
    property var target: null
    property string status: ""
    property bool rejected: false
    property string savedPath: ""
    property var savedIdentity: null
    property bool busy: false
    readonly property bool validIdentity: /^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}$/.test(projectId.text)
        && !!source && projectId.text !== source.projectId && !!projectName.text.trim().length
    readonly property var headingAnchor: intro
    readonly property var outcomeAnchor: statusLabel
    readonly property var previewAnchor: sourceSummary
    signal outcome(bool reviewSource)

    function t(text) { return service ? service.i18n.t(text, service.i18n.revision) : text }
    function resetSource() {
        if (service) service.cancelProjectHandoffCopy()
        source = null; target = null; status = ""; rejected = false; savedPath = ""; savedIdentity = null
        projectId.text = ""; projectName.text = ""
    }
    function cancelCopy() {
        resetSource()
        status = t("已取消。没有写入新文件，当前工程及草稿未改动。")
        outcome(false)
    }
    function checkCopySource(url) {
        resetSource()
        const result = service.inspectProjectHandoffCopy(url)
        source = result.ok ? result : null
        rejected = !result.ok
        status = result.ok ? t("已检查源文件，尚未创建新工程。") : result.error
        outcome(result.ok)
        return result.ok
    }
    function checkCopyTarget(url) {
        target = null
        if (!source) return false
        const result = service.inspectProjectHandoffCopyDestination(url)
        target = result.ok ? result : null
        rejected = !result.ok
        status = result.ok ? t("已选定新路径。确认另存前不会写入。") : result.error
        outcome(false)
        return result.ok
    }
    function queueCopy() {
        if (busy || !target || !validIdentity) return
        busy = true
        rejected = false
        status = t("正在重新检查来源并安全保存新文件…")
        saveTimer.restart()
    }
    function commitCopy() {
        if (!source || !target || !validIdentity) return false
        const result = service.saveProjectHandoffCopy(source.token, projectId.text, projectName.text, target.url)
        rejected = !result.ok
        if (result.ok) {
            source = null; target = null
            savedPath = result.path
            savedIdentity = result
            status = t("新工程交接包已保存。可以稍后在此页检查并导入；当前工程未切换。")
        } else {
            if (result.sourceChanged) { source = null; target = null }
            else if (target && !service.inspectProjectHandoffCopyDestination(target.url).ok) target = null
            status = result.error
        }
        outcome(false)
        return result.ok
    }

    Timer {
        id: saveTimer
        interval: 50
        onTriggered: {
            copy.commitCopy()
            copy.busy = false
        }
    }
    Component.onDestruction: if (service) service.cancelProjectHandoffCopy()
    FileDialog {
        id: sourceDialog
        objectName: "handoffCopySourceDialog"
        title: copy.t("选择复制来源")
        fileMode: FileDialog.OpenFile
        nameFilters: ["FireSystem (*.fshandoff)"]
        onAccepted: copy.checkCopySource(selectedFile)
        onRejected: copy.cancelCopy()
    }
    FileDialog {
        id: targetDialog
        objectName: "handoffCopyTargetDialog"
        title: copy.t("选定新的交接包路径")
        acceptLabel: copy.t("使用此路径")
        fileMode: FileDialog.SaveFile
        options: FileDialog.DontUseNativeDialog | FileDialog.DontConfirmOverwrite | FileDialog.DontResolveSymlinks
        nameFilters: ["FireSystem (*.fshandoff)"]
        defaultSuffix: "fshandoff"
        onAccepted: copy.checkCopyTarget(selectedFile)
        onRejected: {
            copy.target = null
            copy.rejected = false
            copy.status = copy.t("未选定目标路径，未写入任何文件。")
            copy.outcome(false)
        }
    }
    Text {
        id: intro
        objectName: "handoffCopyIntro"
        Layout.fillWidth: true; wrapMode: Text.Wrap; color: WorkbenchStyle.muted
        text: copy.t("从交接包复制配置、流程和工况定义，不复制历史成绩。先检查文件完整性。只生成新文件，不覆盖已有文件，不打开工程或连接设备。")
    }
    WorkbenchButton {
        objectName: "handoffCopyChooseSource"
        primary: !copy.source
        disabled: copy.busy
        text: copy.t("选择并检查源交接包")
        onClicked: { copy.resetSource(); sourceDialog.open() }
    }
    Text {
        id: sourceSummary
        objectName: "handoffCopySourceSummary"
        visible: !!copy.source
        Layout.fillWidth: true; wrapMode: Text.Wrap; textFormat: Text.PlainText
        color: WorkbenchStyle.ink; font.weight: Font.DemiBold
        text: copy.source ? copy.t("来源") + "： " + copy.source.projectName + " · " + copy.source.projectId
            + " · " + copy.source.scenarioCount + " " + copy.t("个工况") : ""
    }
    Text {
        objectName: "handoffCopySourcePath"
        visible: !!copy.source
        Layout.fillWidth: true; wrapMode: Text.WrapAnywhere; textFormat: Text.PlainText; color: WorkbenchStyle.muted
        text: copy.source ? copy.source.sourcePath : ""
    }
    Text {
        objectName: "handoffCopySourceDigest"
        visible: !!copy.source
        Layout.fillWidth: true; wrapMode: Text.WrapAnywhere; textFormat: Text.PlainText; color: WorkbenchStyle.muted
        text: copy.source ? copy.t("源文件 SHA-256") + "： " + copy.source.fileSha256 : ""
    }
    GridLayout {
        visible: !!copy.source; Layout.fillWidth: true; columns: 2
        Text { text: copy.t("新工程标识"); color: WorkbenchStyle.ink }
        FluTextBox { id:projectId; objectName:"handoffCopyNewId"; Layout.fillWidth:true; maximumLength:48; enabled: !copy.busy
            Accessible.name:copy.t("新工程标识") }
        Text { text: copy.t("新工程名称"); color: WorkbenchStyle.ink }
        FluTextBox { id:projectName; objectName:"handoffCopyNewName"; Layout.fillWidth:true; maximumLength:64; enabled: !copy.busy
            Accessible.name:copy.t("新工程名称") }
    }
    Text {
        objectName: "handoffCopyIdRule"
        visible: !!copy.source; Layout.fillWidth: true; wrapMode: Text.Wrap
        color: projectId.text.length && !copy.validIdentity && projectName.text.trim().length
            ? WorkbenchStyle.danger : WorkbenchStyle.muted
        text: copy.source && projectId.text === copy.source.projectId ? copy.t("新标识必须与源工程不同。")
            : copy.t("标识 1–48 字符，以英文字母或数字开头，可用点、下划线和短横线。")
    }
    Text {
        objectName: "handoffCopyScopeLimit"
        visible: !!copy.source; Layout.fillWidth: true; wrapMode: Text.Wrap; color: WorkbenchStyle.muted
        text: copy.t("标识只检查当前工程、草稿和已知本机记录，不搜索全盘。使用新项目之前，请重新核对继承的网口与通道配置。")
    }
    WorkbenchButton {
        objectName: "handoffCopyChooseTarget"; visible: !!copy.source
        text: copy.t("选择新文件路径")
        disabled: copy.busy
        onClicked: { copy.target = null; copy.status = ""; targetDialog.open() }
    }
    Text {
        objectName: "handoffCopyTargetPath"
        visible: !!copy.target; Layout.fillWidth: true; wrapMode: Text.WrapAnywhere
        textFormat: Text.PlainText; color: WorkbenchStyle.ink
        text: copy.target ? copy.t("写入新文件") + "： " + copy.target.path
            + "\n" + copy.t("新工程") + "： " + projectName.text.trim() + " · " + projectId.text : ""
    }
    Flow {
        visible: !!copy.source; Layout.fillWidth: true; spacing: 8
        WorkbenchButton {
            objectName: "handoffCopyConfirm"; primary: true; text: copy.t("确认另存")
            disabled: copy.busy || !copy.target || !copy.validIdentity
            onClicked: copy.queueCopy()
        }
        WorkbenchButton { objectName: "handoffCopyCancel"; text: copy.t("取消另存"); disabled: copy.busy; onClicked: copy.cancelCopy() }
    }
    NoticeBanner {
        id: statusLabel; objectName: "handoffCopyState"
        Layout.fillWidth: true; visible: !!copy.status; kind: copy.rejected ? "warning" : "info"; text: copy.status
    }
    Text {
        objectName: "handoffCopySavedPath"; visible: !!copy.savedPath
        Layout.fillWidth: true; wrapMode: Text.WrapAnywhere; textFormat: Text.PlainText; color: WorkbenchStyle.ink
        text: copy.savedIdentity ? copy.savedIdentity.projectName + " · " + copy.savedIdentity.projectId
            + " · " + copy.savedIdentity.scenarioCount + " " + copy.t("个工况") + "\n" + copy.savedPath : ""
    }
}
