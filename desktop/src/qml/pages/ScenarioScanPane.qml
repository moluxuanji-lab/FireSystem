pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import FluentUI
import "../components"

ColumnLayout {
    id: pane
    objectName: "scenarioScanPane"
    property var service
    property var context: ({})
    property var book: ({})
    property var selectedCase: null
    property bool canInspect: false
    property bool draftPending: false
    property string timeText: "0"
    property var scan: null
    property bool changed: false
    readonly property int stepMs: context.graph?.scanMs || 0
    readonly property int endMs: selectedCase?.endMs ?? -1
    readonly property bool alignedRange: stepMs > 0 && endMs >= 0 && endMs % stepMs === 0
    readonly property int positionMs: /^[0-9]{1,8}$/.test(timeText) ? Number(timeText) : -1
    readonly property bool exactPosition: alignedRange && positionMs >= 0 && positionMs <= endMs && positionMs % stepMs === 0
    readonly property var stepAnchor: timeControls
    readonly property var controlAnchor: controlsLabel
    signal inspected()

    function t(text) { return service ? service.i18n.t(text, service.i18n.revision) : text }
    function clear() { scan = null; changed = false }
    function invalidate() { if (scan !== null) changed = true; scan = null }
    function inspect() {
        if (!canInspect || !selectedCase || !service) return
        scan = service.inspectScenarioScan(book, selectedCase.id, timeText)
        changed = false
        inspected()
    }
    function go(ms) { timeText = String(ms); inspect() }
    onSelectedCaseChanged: { clear(); timeText = "0"; changed = false }
    onContextChanged: { clear(); timeText = "0"; changed = false }
    onCanInspectChanged: { if (!canInspect) invalidate() }
    onTimeTextChanged: {
        if (timeField && timeField.text !== timeText) timeField.text = timeText
        invalidate()
    }

    function conditionText(state) {
        if (state === "true") return t("成立")
        if (state === "false") return t("不成立")
        return t("未知")
    }
    function inputText(row) {
        if (row.quality === "fresh" && row.valid) return t("有效") + " · " + row.value
        if (row.quality === "expired") return t("已过期 · 没有有效数值")
        if (row.quality === "offline") return t("离线样本 · 没有有效数值")
        return t("从未收到样本")
    }

    function eventDetails(event) {
        const f = event.fields || ({})
        const parts = []
        if (f.condition) parts.push(t("条件") + " " + f.condition)
        if (f.output) parts.push(t("输出") + " " + f.output + (f.physical ? " / " + f.physical : ""))
        if (f.ms !== undefined) parts.push(t("时长") + " " + f.ms + " ms")
        if (f.flag) parts.push(t("标志") + " " + f.flag + " · " + (f.value ? t("置位") : t("清零")))
        if (f.input) parts.push(t("采样") + " " + f.input + (f.physical ? " / " + f.physical : "")
            + " · " + (f.valid ? f.value : t("没有有效数值")))
        if (f.text) parts.push(f.text)
        return parts.length ? parts.join(" · ") : t("本拍已提交")
    }

    spacing: 10
    Text {
        id: controlsLabel
        objectName: "scenarioScanHeading"
        Layout.fillWidth: true; textFormat: Text.PlainText; color: WorkbenchStyle.ink
        wrapMode: Text.Wrap; font.pixelSize: 16; font.weight: Font.DemiBold
        text: pane.t("逐拍诊断") + " · " + (pane.selectedCase?.name || "—")
    }
    Text {
        Layout.fillWidth: true; wrapMode: Text.Wrap; color: WorkbenchStyle.muted
        text: pane.t("仅检查当前已应用的流程和当前工况，不重放历史报告。")
            + (pane.draftPending ? " " + pane.t("工况包有未保存改动。") : "")
    }
    Text {
        objectName: "scenarioScanRange"
        Layout.fillWidth: true; wrapMode: Text.Wrap; color: WorkbenchStyle.muted
        text: pane.alignedRange
            ? pane.t("可查看") + " 0–" + pane.endMs + " ms · " + pane.t("每隔") + " " + pane.stepMs + " ms"
            : pane.t("当前结束时刻未与扫描周期对齐。请先检查流程图及工况时长。")
    }
    GridLayout {
        id: timeControls
        objectName: "scenarioScanTimeControls"
        columns: 2; Layout.fillWidth: true
        Text { color: WorkbenchStyle.ink; text: pane.t("扫描时刻（ms）") }
        FluTextBox {
            id: timeField
            objectName: "scenarioScanTime"; Layout.fillWidth: true; Layout.maximumWidth: 240
            enabled: pane.canInspect; text: "0"; maximumLength: 16
            Accessible.name: pane.t("扫描时刻（ms）")
            onTextEdited: pane.timeText = text
            onAccepted: pane.inspect()
        }
    }
    Flow {
        Layout.fillWidth: true; spacing: 6
        WorkbenchButton {
            objectName: "scenarioScanInspect"; text: pane.t("查看此拍"); primary: true
            disabled: !pane.canInspect; onClicked: pane.inspect()
        }
        WorkbenchButton {
            objectName: "scenarioScanFirst"; text: pane.t("首拍")
            disabled: !pane.canInspect || !pane.alignedRange; onClicked: pane.go(0)
        }
        WorkbenchButton {
            objectName: "scenarioScanPrevious"; text: pane.t("前一拍")
            disabled: !pane.canInspect || !pane.exactPosition || pane.positionMs < pane.stepMs
            onClicked: pane.go(pane.positionMs - pane.stepMs)
        }
        WorkbenchButton {
            objectName: "scenarioScanNext"; text: pane.t("后一拍")
            disabled: !pane.canInspect || !pane.exactPosition || pane.positionMs >= pane.endMs
            onClicked: pane.go(pane.positionMs + pane.stepMs)
        }
        WorkbenchButton {
            objectName: "scenarioScanLast"; text: pane.t("末拍")
            disabled: !pane.canInspect || !pane.alignedRange; onClicked: pane.go(pane.endMs)
        }
    }
    NoticeBanner {
        id: statusBlock
        objectName: "scenarioScanStatus"; Layout.fillWidth: true
        kind: (!pane.canInspect || (pane.scan && (!pane.scan.ok || pane.scan.status === "rejected"))) ? "warning" : "info"
        text: {
            if (!pane.canInspect) return pane.t("请先应用或撤销正在编辑的工况和流程草稿。")
            if (!pane.scan) return pane.changed ? pane.t("时刻或工况有变，请重新查看。") : pane.t("尚未查看任何一拍。")
            if (!pane.scan.ok)
                return pane.scan.error + (pane.scan.stopMs !== undefined ? " · " + pane.t("实际停止于") + " " + pane.scan.stopMs + " ms"
                    : pane.scan.location ? " · " + pane.scan.location : "")
            return pane.scan.timeMs + " ms · " + (pane.scan.status === "rejected"
                ? pane.t("本拍被拒绝：新动作未提交；此前已到期的输出仍正常关闭。")
                : pane.t("已观察本拍。条件为动作前求值，标志和输出为本拍末态；不改成绩。"))
        }
    }
    Text {
        objectName: "scenarioScanScope"
        visible: !!pane.scan?.ok; Layout.fillWidth: true; wrapMode: Text.Wrap
        textFormat: Text.PlainText; color: WorkbenchStyle.muted
        text: visible ? (pane.scan.caseName || "—") + " · " + pane.t("工程") + " " + pane.scan.projectSha256.slice(0, 12)
            + " · " + pane.t("图") + " " + pane.scan.graphSha256.slice(0, 12)
            + " · " + pane.t("工况") + " " + pane.scan.caseSha256.slice(0, 12) : ""
    }
    WorkbenchComboBox {
        id: groups
        objectName: "scenarioScanGroup"; visible: !!pane.scan?.ok; Layout.fillWidth: true; Layout.maximumWidth: 320
        Accessible.name: pane.t("本拍数据类别")
        model: [pane.t("输入"), pane.t("条件"), pane.t("标志"), pane.t("输出"), pane.t("本拍提交事件")]
    }
    readonly property var displayed: {
        if (!pane.scan?.ok || groups.currentIndex < 0) return []
        const keys = ["inputs", "conditions", "flags", "outputs", "events"]
        return pane.scan[keys[groups.currentIndex]] || []
    }
    Text {
        objectName: "scenarioScanEmpty"
        Layout.fillWidth: true; wrapMode: Text.Wrap; color: WorkbenchStyle.muted
        visible: !!pane.scan?.ok && pane.displayed.length === 0
        text: groups.currentIndex === 1 && pane.scan?.conditionsAvailable === false
            ? pane.t("拒绝拍没有可展示的条件求值；不能用未知或不成立替代。")
            : groups.currentIndex === 4 ? pane.t("本拍没有已提交的动作或到期事件。") : pane.t("该类别没有定义。")
    }
    ListView {
        id: rows
        objectName: "scenarioScanRows"
        Layout.fillWidth: true; visible: !!pane.scan?.ok && count > 0; clip: true
        implicitHeight: Math.min(264, count * 78)
        model: pane.displayed
        ScrollBar.vertical: ScrollBar {}
        delegate: Item {
            id: rowItem
            required property int index
            required property var modelData
            width: rows.width - 13; height: Math.max(60, dataText.implicitHeight + 16)
            readonly property int group: groups.currentIndex
            readonly property var row: modelData
            readonly property var fields: row.fields || ({})
            Rectangle {
                anchors.fill: parent; anchors.bottomMargin: 4; radius: 5
                color: WorkbenchStyle.surface; border.color: WorkbenchStyle.line
            }
            Column {
                id: dataText
                x: 10; y: 6; width: Math.max(0, parent.width - 20); spacing: 2
                Text {
                    objectName: "scenarioScanRowTitle" + rowItem.index
                    width: dataText.width; wrapMode: Text.Wrap
                    color: WorkbenchStyle.ink; font.weight: Font.DemiBold; textFormat: Text.PlainText
                    text: rowItem.group === 4 ? rowItem.row.event + (rowItem.fields.action ? " · " + rowItem.fields.action
                        : rowItem.fields.output ? " · " + rowItem.fields.output : "") :
                        rowItem.row.id + (rowItem.row.physical ? " · " + rowItem.row.physical : "")
                }
                Text {
                    objectName: "scenarioScanRowValue" + rowItem.index
                    width: dataText.width; wrapMode: Text.Wrap
                    color: WorkbenchStyle.muted; textFormat: Text.PlainText
                    text: {
                        const data = rowItem.row
                        if (rowItem.group === 0) return pane.inputText(data)
                            + (data.sampledAtMs !== null ? " · " + pane.t("样本") + " " + data.sampledAtMs + " ms" : "")
                            + " · " + pane.t("有效期") + " " + data.ttlMs + " ms"
                        if (rowItem.group === 1) {
                            const h = data.hold
                            return pane.conditionText(data.state) + (!h ? "" : " · " + h.source + " · " + (h.active
                                ? pane.t("起点") + " " + h.sinceMs + " ms · " + h.elapsedMs + " / " + h.requiredMs + " ms"
                                : pane.t("未计时") + " · " + pane.t("要求") + " " + h.requiredMs + " ms"))
                        }
                        if (rowItem.group === 2) return data.value ? pane.t("置位") : pane.t("清零")
                        if (rowItem.group === 3) return data.on ? pane.t("开启") + " · " + data.openedAtMs + " ms / " + data.durationMs + " ms" : pane.t("关闭")
                        return pane.eventDetails(data)
                    }
                }
            }
        }
    }
}
