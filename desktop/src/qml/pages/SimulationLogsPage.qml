pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import QtQuick.Layouts
import "../components"

WorkbenchPage {
    id: page
    objectName: "simulationLogsPage"
    property var service: null
    readonly property var i18n: service ? service.i18n : null
    // Snapshots belong to the page, never to the controller or the session.
    property var records: []
    property string origin: ""
    property int omitted: 0
    property bool partial: false
    property bool loaded: false
    property string errorKey: ""
    property int errorRow: 0
    property int pageNumber: 0
    readonly property int pageSize: 12
    readonly property var levelKeys: ["", "info", "warning", "error"]
    readonly property var levelLabels: [t("全部级别"), t("信息"), t("警告"), t("错误")]
    readonly property var filtered: {
        const level = levelKeys[severity.currentIndex] || ""
        return level ? records.filter(row => row.level === level) : records
    }
    readonly property int pageCount: Math.ceil(filtered.length / pageSize)
    readonly property var visibleRows: filtered.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize)

    function t(key) { return i18n ? i18n.t(key, i18n.revision) : key }
    function openJournal(url, example) {
        if (!service) return
        const result = (example==="saved" || example==="previous") ? service.savedSimulationJournal(example==="previous") : example ? service.exampleSimulationJournal() : service.openSimulationJournal(url)
        errorKey = result.ok ? "" : result.error
        errorRow = result.row || 0
        if (!result.ok) return // keep the last successfully loaded snapshot
        pageNumber = 0
        severity.currentIndex = 0
        partial=!!result.partial;omitted=result.omittedRecords||0
        records = result.records
        origin = result.origin
        loaded = true
    }

    FileDialog {
        id: dialog
        fileMode: FileDialog.OpenFile
        nameFilters: ["JSON (*.json)"]
        onAccepted: page.openJournal(selectedFile, false)
    }
    PageHeader {
        service: page.service
        parentLabel: page.t("维护工具")
        parentPage: "maintenance"
        pageTitle: page.t("日志与审计")
    }
    SectionCard {
        Layout.fillWidth: true
        title: page.t("离线模拟日志")
        glyph: "log"
        Text {
            Layout.fillWidth: true
            text: page.t("仅查看模拟记录，不连接设备。时间从本次模拟开始计算。")
            color: WorkbenchStyle.muted
            wrapMode: Text.Wrap
        }
        Flow {
            Layout.fillWidth: true
            spacing: 8
            WorkbenchButton {
                objectName: "openLogExample"
                text: page.t("加载示例")
                onClicked: page.openJournal("", true)
            }
            WorkbenchButton {objectName:"openPreviousAudit";text:"上一模拟会话";onClicked:page.openJournal("","previous")}
            WorkbenchButton {objectName:"openSavedAudit";text:"最近模拟会话";onClicked:page.openJournal("","saved")}
            WorkbenchButton {
                text: page.t("打开日志文件")
                onClicked: dialog.open()
            }
        }
        Text {
            objectName: "logError"
            visible: page.errorKey !== ""
            Layout.fillWidth: true
            color: WorkbenchStyle.danger
            wrapMode: Text.Wrap
            text: page.t(page.errorKey) + (page.errorRow > 0 ? " · #" + page.errorRow : "") + (page.loaded?" · "+page.t("仍显示上次成功载入的记录")+"："+page.origin:"")
            textFormat: Text.PlainText
        }
    }
    SectionCard {
        Layout.fillWidth: true
        title: page.loaded ? page.t("记录") : page.t("尚未载入日志")
        Text {
            visible: page.loaded
            Layout.fillWidth: true
            text: page.origin+(page.partial?" · "+page.t("失败的部分轨迹"):"")+(page.omitted?" · "+page.t("未显示记录数")+" "+page.omitted:"")
            textFormat: Text.PlainText
            wrapMode: Text.WrapAnywhere
            color: WorkbenchStyle.muted
        }
        RowLayout {
            visible: page.loaded
            Layout.fillWidth: true
            WorkbenchComboBox {
                id: severity
                objectName: "logLevelFilter"
                // Stable IDs keep the selection when the display language changes.
                model: page.levelKeys
                displayText: page.levelLabels[currentIndex] || ""
                delegate: ItemDelegate {
                    required property int index
                    width: severity.width
                    text: page.levelLabels[index]
                    highlighted: severity.highlightedIndex === index
                }
                onCurrentIndexChanged: page.pageNumber = 0
            }
            Text {
                Layout.fillWidth: true
                text: page.filtered.length + " / " + page.records.length
                color: WorkbenchStyle.muted
            }
        }
        Text {
            visible: page.loaded && page.filtered.length === 0
            text: page.t("没有符合条件的记录")
            color: WorkbenchStyle.muted
        }
        Repeater {
            model: page.visibleRows
            delegate: ColumnLayout {
                id: record
                required property var modelData
                Layout.fillWidth: true
                spacing: 4
                Text {
                    Layout.fillWidth: true
                    text: "+" + record.modelData.timeMs + " ms  ·  "
                          + page.levelLabels[page.levelKeys.indexOf(record.modelData.level)]
                          + "  ·  " + record.modelData.source
                    textFormat: Text.PlainText
                    wrapMode: Text.WrapAnywhere
                    color: WorkbenchStyle.muted
                }
                Text {
                    Layout.fillWidth: true
                    text: record.modelData.event
                    textFormat: Text.PlainText
                    font.weight: Font.DemiBold
                    color: WorkbenchStyle.ink
                    wrapMode: Text.WrapAnywhere
                }
                Text {
                    Layout.fillWidth: true
                    text: record.modelData.detail
                    textFormat: Text.PlainText
                    color: WorkbenchStyle.ink
                    wrapMode: Text.WrapAnywhere
                }
                Text {
                    Layout.fillWidth:true;wrapMode:Text.WrapAnywhere;textFormat:Text.PlainText;color:WorkbenchStyle.muted
                    visible:!!record.modelData.fields && (!!record.modelData.fields.target || !!record.modelData.fields.recordedUtc)
                    text:visible?(record.modelData.fields.target?"工程 "+record.modelData.fields.target+"    ":"")+(record.modelData.fields.recordedUtc?"UTC "+record.modelData.fields.recordedUtc:""):""
                }
                WorkbenchButton {visible:!!record.modelData.fields&&Object.keys(record.modelData.fields).length>0
                    property bool expanded:false;id:detailsToggle;text:expanded?"收起字段":"详细字段";onClicked:expanded=!expanded}
                Text {Layout.fillWidth:true;visible:detailsToggle.expanded&&!!record.modelData.fields;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.ink
                    text:visible?Object.keys(record.modelData.fields).sort().map(k=>k+" = "+record.modelData.fields[k]).join("\n"):""}
                Rectangle { Layout.fillWidth: true; implicitHeight: 1; color: WorkbenchStyle.line }
            }
        }
        RowLayout {
            visible: page.pageCount > 1
            WorkbenchButton {
                objectName: "logPrev"
                text: "‹"
                Accessible.name: page.t("上一页")
                disabled: page.pageNumber === 0
                onClicked: --page.pageNumber
            }
            Text { text: (page.pageNumber + 1) + " / " + page.pageCount; color: WorkbenchStyle.ink }
            WorkbenchButton {
                objectName: "logNext"
                text: "›"
                Accessible.name: page.t("下一页")
                disabled: page.pageNumber + 1 >= page.pageCount
                onClicked: ++page.pageNumber
            }
        }
    }
}
