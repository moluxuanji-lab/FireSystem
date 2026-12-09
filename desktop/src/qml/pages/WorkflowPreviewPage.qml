pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import FluentUI
import QtQuick.Layouts
import "../components"

WorkbenchPage {
    id: page
    objectName: "workflowPreviewPage"
    property var service: null
    readonly property var i18n: service ? service.i18n : null
    property var snapshot: null
    property string errorKey: ""
    function t(k) { return i18n ? i18n.t(k, i18n.revision) : k }
    function draft() {
        return {format: "firesystem.offline-workflow", version: 1, logicalInput: tag.text,
                channel: mapped.currentText, comparison: "atLeast", thresholdC: threshold.value,
                alarm: "level1", logEvent: custom.text}
    }
    function replay() {
        if (!service) return
        const frames = [{timeMs: 0, channel: "T1", valueC: sampleOne.value},
                        {timeMs: 0, channel: "T2", valueC: sampleTwo.value}]
        const r = service.simulateWorkflow(draft(), frames)
        errorKey = r.ok ? "" : r.error
        snapshot = r.ok ? r.journal : null
    }
    Component.onCompleted: {
        if (!service || !service.activeOfflineProject.workflow) return
        const w=service.activeOfflineProject.workflow
        tag.text=w.logicalInput; mapped.currentIndex=w.channel === "T2" ? 1 : 0
        threshold.value=w.thresholdC; custom.text=w.logEvent
    }
    function resetResult() { snapshot = null; errorKey = "" }
    FileDialog {
        id: saveLog
        fileMode: FileDialog.SaveFile
        defaultSuffix: "json"
        nameFilters: ["Simulation journal (*.json)"]
        onAccepted: {
            if (!page.snapshot) return
            const r=page.service.exportWorkflowJournal(selectedFile, page.draft(),
                [{timeMs: 0, channel:"T1", valueC: sampleOne.value},
                 {timeMs: 0, channel:"T2", valueC: sampleTwo.value}])
            page.errorKey = r.ok ? "" : r.error
        }
    }

    PageHeader {
        service: page.service
        parentLabel: page.t("工程配置")
        parentPage: "engineering"
        pageTitle: page.t("流程设计")
    }
    WorkbenchButton {text:page.t("可编程流程图");objectName:"openGraphDesigner";onClicked:page.service.navigateTo("graph-designer")}
    SectionCard {
        Layout.fillWidth: true
        title: page.t("离线流程预览")
        glyph: "flow"
        Text {
            Layout.fillWidth: true
            text: page.t("模拟输入 → 条件 → 一级报警与日志。不向设备下发。")
            wrapMode: Text.Wrap
            color: WorkbenchStyle.muted
        }
        GridLayout {
            Layout.fillWidth: true
            columns: 2
            columnSpacing: 12; rowSpacing: 8
            Text { text: page.t("映射通道"); color: WorkbenchStyle.ink }
            WorkbenchComboBox {
                id: mapped; objectName: "workflowChannel"; model: ["T1", "T2"]
                Layout.fillWidth: true
                onCurrentIndexChanged: page.resetResult()
            }
            Text { text: page.t("逻辑输入"); color: WorkbenchStyle.ink }
            FluTextBox {
                id: tag; objectName: "workflowTag"; text: "cabinet.temperature"; maximumLength: 32
                Layout.fillWidth: true; selectByMouse: true
                onTextChanged: page.resetResult()
            }
            Text { text: page.t("阈值（≥ °C）"); color: WorkbenchStyle.ink }
            FluSpinBox {
                id: threshold; objectName: "workflowThreshold"
                from: -100; to: 250; value: 80; editable: true
                onValueChanged: page.resetResult()
            }
            Text { text: page.t("自定义日志"); color: WorkbenchStyle.ink }
            FluTextBox {
                id: custom; objectName: "workflowLogCode"; text: "USER.TEMP_HIGH"
                placeholderText: "USER.…"; maximumLength: 44; Layout.fillWidth: true; selectByMouse: true
                onTextChanged: page.resetResult()
            }
        }
        WorkbenchButton {
            objectName: "applyWorkflowDraft"
            text: page.t("应用到当前离线工程")
            onClicked: {
                const p=Object.assign({}, page.service.activeOfflineProject)
                p.workflow=page.draft()
                const r=page.service.activateOfflineProject(p)
                page.errorKey=r.ok ? "" : r.error
                if (r.ok) page.service.navigateTo("config")
            }
        }
        Text {
            Layout.fillWidth: true
            text: page.t("自定义事件以 USER. 开头；留空不影响报警审计。")
            color: WorkbenchStyle.muted; wrapMode: Text.Wrap
        }
    }

    SectionCard {
        Layout.fillWidth: true
        title: page.t("模拟输入")
        GridLayout {
            columns: 2
            Text { text: "T1 · °C"; color: WorkbenchStyle.ink }
            FluSpinBox { id: sampleOne; objectName: "workflowSample1"; from: -100; to: 250; value: 80; editable: true; onValueChanged: page.resetResult() }
            Text { text: "T2 · °C"; color: WorkbenchStyle.ink }
            FluSpinBox { id: sampleTwo; objectName: "workflowSample2"; from: -100; to: 250; value: 25; editable: true; onValueChanged: page.resetResult() }
        }
        WorkbenchButton { objectName: "runWorkflowPreview"; primary: true; text: page.t("运行离线预览"); onClicked: page.replay() }
        Text {
            Layout.fillWidth: true; visible: page.errorKey !== ""; color: WorkbenchStyle.danger; wrapMode: Text.Wrap
            text: page.t(page.errorKey)
        }
    }

    SectionCard {
        visible: page.snapshot !== null
        Layout.fillWidth: true
        title: page.t("模拟事件")
        Repeater {
            model: page.snapshot ? page.snapshot.records : []
            delegate: Text {
                required property var modelData
                Layout.fillWidth: true
                text: "+" + modelData.timeMs + " ms · " + modelData.source + " · " + modelData.event
                textFormat: Text.PlainText; wrapMode: Text.WrapAnywhere; color: WorkbenchStyle.ink
            }
        }
        WorkbenchButton {
            text: page.t("另存模拟日志")
            onClicked: saveLog.open()
        }
    }
}
