pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import QtQuick.Layouts
import "../components"

WorkbenchPage {
    id: page
    objectName: "projectHandoffPage"
    property var service
    property var outgoing: ({})
    property var inspected: null
    property string inboundStatus: ""
    property bool inboundError: false
    property string exportStatus: ""
    property bool exportError: false
    property bool detailsOpen: false

    function t(k) { return service ? service.i18n.t(k,service.i18n.revision) : k }
    function sync() { if(service) outgoing=service.projectHandoffStatus() }
    function checkFile(url) {
        const r=service.inspectProjectHandoff(url)
        inspected=r.ok?r:null
        detailsOpen=false
        inboundError=!r.ok || !r.canImport
        inboundStatus=r.ok?(r.conflict||t("检查通过，尚未导入")):r.error
        locateOutcome.restart()
        return r.ok
    }
    function commit() {
        if (!inspected || !inspected.canImport) return false
        const r=service.importProjectHandoff(inspected.token)
        inboundError=!r.ok
        inboundStatus=r.ok?t("已打开整份工程交接包。工况已就绪，请在验收工况里重新运行。"):r.error
        inspected=null
        locateOutcome.restart()
        sync()
        return r.ok
    }
    function cancel() {
        service.cancelProjectHandoff()
        inboundError=false
        inboundStatus=t("已取消；当前工程和本机工况未改动")
        inspected=null
        locateOutcome.restart()
    }
    function chooseSource() {
        service.cancelProjectHandoff()
        inspected=null
        inboundStatus=""
        sourceDialog.open()
    }
    function saveFile(url) {
        const r=service.exportProjectHandoff(url)
        exportError=!r.ok
        exportStatus=r.ok?t("交接包已保存，可在另一台电脑检查并导入。"):r.error
        sync()
        return r.ok
    }
    Timer {
        id:locateOutcome
        interval:80
        onTriggered:page.reveal(page.inspected?previewLabel:incomingState)
    }
    Timer {
        id: locateCopy
        interval: 90
        property var copyAnchor: null
        onTriggered: if (copyAnchor) page.reveal(copyAnchor)
    }
    Component.onCompleted: sync()
    Component.onDestruction: if(service)service.cancelProjectHandoff()
    Connections {
        target:page.service
        function onOfflineProjectChanged(){ page.sync() }
        function onUiDraftChanged(){ page.sync() }
    }

    FileDialog {
        id:outputDialog
        objectName:"handoffSaveDialog"
        title:page.t("保存工程交接包")
        fileMode:FileDialog.SaveFile
        nameFilters:["FireSystem (*.fshandoff)"]
        defaultSuffix:"fshandoff"
        onAccepted:page.saveFile(selectedFile)
    }
    FileDialog {
        id:sourceDialog
        objectName:"handoffCheckDialog"
        title:page.t("检查工程交接包")
        fileMode:FileDialog.OpenFile
        nameFilters:["FireSystem (*.fshandoff)"]
        onAccepted:page.checkFile(selectedFile)
        onRejected:page.cancel()
    }

    PageHeader { service:page.service; parentLabel:page.t("工程配置"); parentPage:"engineering"; pageTitle:page.t("工程交接") }
    SectionCard {
        Layout.fillWidth:true; title:page.t("检查并导入"); glyph:"folder"
        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.t("检查只读取文件。确认后才同时打开工程和工况；不覆盖同标识的另一版本或不同本机工况。") }
        Flow {
            Layout.fillWidth:true; spacing:8
            WorkbenchButton { objectName:"handoffCheck"; primary:!page.inspected; text:page.t("选择并检查交接包"); onClicked:page.chooseSource() }
            WorkbenchButton { objectName:"handoffGoToCopy"; text:page.t("另存为新工程")
                onClicked:{locateCopy.copyAnchor=copyPane.headingAnchor; locateCopy.restart()} }
            WorkbenchButton { objectName:"handoffToggleDetails"; visible:!!page.inspected
                text:page.t(page.detailsOpen?"收起文件详情":"文件详情"); onClicked:page.detailsOpen=!page.detailsOpen }
        }
        Text {
            id:previewLabel
            objectName:"handoffIncoming"; Layout.fillWidth:true; visible:!!page.inspected
            textFormat:Text.PlainText; color:WorkbenchStyle.ink; wrapMode:Text.Wrap; font.weight:Font.DemiBold
            text:page.inspected?page.inspected.projectName+"  ·  "+page.inspected.projectId+"  ·  "+page.inspected.scenarioCount+" "+page.t("个工况"):""
        }
        Text {
            objectName:"handoffIncomingVersion"; Layout.fillWidth:true; visible:!!page.inspected
            textFormat:Text.PlainText; color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            text:page.inspected?page.inspected.fileName+"  ·  "+page.t("工程版本")+" "+page.inspected.scope.projectSha256.slice(0,12)
                +"  ·  "+page.t("流程源摘要")+" "+page.inspected.scope.graphSha256.slice(0,12)
                +"  ·  "+page.t("工况摘要")+" "+page.inspected.scope.scenariosSha256.slice(0,12):""
        }
        Text { objectName:"handoffSourcePath"; visible:!!page.inspected && page.detailsOpen; Layout.fillWidth:true
            textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.muted
            text:page.inspected?page.inspected.sourcePath:"" }
        Text { objectName:"handoffScenarioNames"; visible:!!page.inspected && page.inspected.scenarioCount>0; Layout.fillWidth:true
            textFormat:Text.PlainText; wrapMode:Text.Wrap; color:WorkbenchStyle.ink
            text:page.inspected?page.inspected.scenarioNames.join("、")+(page.inspected.scenarioCount>3?"…":""):"" }
        NoticeBanner { id:incomingState; objectName:"handoffIncomingState"; Layout.fillWidth:true; visible:page.inboundStatus!==""; kind:page.inboundError?"warning":"info"; text:page.inboundStatus }
        Flow {
            Layout.fillWidth:true; spacing:8; visible:!!page.inspected
            WorkbenchButton { objectName:"handoffImport"; primary:true; text:page.t("确认导入"); disabled:!page.inspected || !page.inspected.canImport
                onClicked:page.commit() }
            WorkbenchButton { objectName:"handoffCancel"; text:page.t("取消检查"); onClicked:page.cancel() }
        }
    }
    SectionCard {
        Layout.fillWidth:true; title:page.t("导出当前工程"); glyph:"up"
        Text {
            objectName:"handoffOutgoing"; Layout.fillWidth:true; textFormat:Text.PlainText; color:WorkbenchStyle.ink; wrapMode:Text.Wrap
            text:(page.outgoing.projectName||"—")+"  ·  "+(page.outgoing.projectId||"—")
              +"  ·  "+(page.outgoing.scenarioCount??"—")+" "+page.t("个已保存工况")
        }
        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.t("仅包括已应用的离线配置、完整流程及已保存的工况定义；不含账号、许可、密钥、日志或运行结果。不会连接设备。") }
        NoticeBanner { objectName:"handoffExportBlock"; Layout.fillWidth:true; visible:!page.outgoing.ok && !!page.outgoing.error
            kind:"warning"; text:page.outgoing.error||"" }
        WorkbenchButton {
            objectName:"handoffSave"; text:page.t("保存交接包"); disabled:!page.outgoing.ok
            onClicked:{ outputDialog.currentFile=page.service.suggestedExportFileUrl(page.outgoing.projectId+".fshandoff");outputDialog.open() }
        }
        NoticeBanner { objectName:"handoffExportState"; Layout.fillWidth:true; visible:page.exportStatus!==""; kind:page.exportError?"warning":"info"; text:page.exportStatus }
    }
    ProjectHandoffCopyPane {
        id: copyPane; Layout.fillWidth: true; service: page.service
        onOutcome: function(reviewSource) {
            locateCopy.copyAnchor = reviewSource ? copyPane.previewAnchor : copyPane.outcomeAnchor
            locateCopy.restart()
        }
    }
}
