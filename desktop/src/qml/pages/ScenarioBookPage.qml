pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import FluentUI
import "../components"

WorkbenchPage {
    id: page
    objectName: "scenarioBookPage"
    property var service
    property var context: ({})
    property var book: ({cases: [], reports: {}})
    property var live: ({})
    property var undo: null
    property int epoch: -1
    property int selected: -1
    property int sampleIndex: -1
    property int expectIndex: -1
    property bool dirty: false
    property bool unavailable: false
    property bool rejected: false
    property string savedBinding: "empty"
    readonly property bool needsBinding: savedBinding === "legacy" || savedBinding === "stale"
    property string notice: ""
    property string sampleNotice: ""
    property string expectationNotice: ""
    property string sampleBase: ""
    property string expectationBase: ""

    readonly property var graph: context.graph || ({})
    readonly property var inputs: graph.inputs || []
    readonly property var outputs: graph.outputs || []
    readonly property var events: (graph.actions || []).filter(a => a.op === "log" || a.op === "alarm")
    readonly property var list: book.cases || []
    readonly property var scenario: selected >= 0 && selected < list.length ? list[selected] : null
    readonly property var report: scenario ? book.reports[scenario.id] : null
    readonly property bool fresh: !!scenario && isFresh(scenario)
    readonly property bool canRun: !context.graphDraftPending && !unavailable && list.length > 0
    readonly property bool samplePending: !!scenario && (sampleIndex >= 0 || (sampleBase.length > 0 && JSON.stringify(sampleFields()) !== sampleBase))
    readonly property bool expectationPending: !!scenario && (expectIndex >= 0 || (expectationBase.length > 0 && JSON.stringify(expectationFields()) !== expectationBase))
    readonly property bool rowEditing: !!scenario && (samplePending || expectationPending || caseName.text.trim() !== scenario.name || endAt.value !== scenario.endMs)
    readonly property var summary: list.reduce((a, c) => {
        if (page.isFresh(c) && !(page.scenario && c.id === page.scenario.id && page.rowEditing)) ++a[page.book.reports[c.id].status]; else ++a.pending
        return a
    }, {pass:0, fail:0, unknown:0, pending:0})

    function t(key) { return service ? service.i18n.t(key, service.i18n.revision) : key }
    function copy(data) { return JSON.parse(JSON.stringify(data)) }
    function isFresh(c) {
        const saved = book.reports[c.id]
        return !context.graphDraftPending && live[c.id] === true && !!saved &&
            saved.projectSha256 === context.projectSha256 && saved.graphSha256 === context.graphSha256
    }
    function stateText(status) {
        if (status === "pass") return t("通过")
        if (status === "fail") return t("失败")
        if (status === "unknown") return t("无法判定")
        return t("待运行")
    }
    function activeLabel(item) {
        if (scenario && item.id === scenario.id && rowEditing) return t("待运行")
        return isFresh(item) ? stateText(book.reports[item.id].status) : stateText("")
    }
    function announce(ok, msg) {
        notice = msg
        rejected = !ok
    }
    function load(resume) {
        if (!service) return
        context = service.scenarioContext()
        epoch = service.draftEpoch
        const draft = resume ? service.uiDraft("scenarios") : ({})
        const r = service.loadScenarioBook()
        savedBinding = r.binding || "empty"
        live = ({}); undo = null
        if (draft.book && draft.book.projectId === context.projectId) {
            book = copy(draft.book)
            live = copy(draft.live || {})
            dirty = draft.dirty === true
            unavailable = false
            select(Math.min(draft.selected ?? 0, list.length - 1))
            if (draft.editor && scenario && draft.editor.caseId === scenario.id) restoreFields(draft.editor)
            return
        }
        dirty = false
        unavailable = !r.ok
        if (r.ok) {
            book = copy(r.document)
            announce(true, list.length ? t("已读取本地工况；存档结果仅供回看") : "")
        } else {
            book = {cases:[], reports:{}}
            announce(false, r.error)
        }
        select(list.length ? 0 : -1)
    }
    function sampleFields() {
        const input = inputs[inputChoice.currentIndex]
        return {ref:input ? input.id+" / "+input.physical : "", at:sampleAt.value, n:sampleValue.value, offline:sampleOffline.checked}
    }
    function expectationFields() {
        const k=expectationKind.currentIndex, x=(k===2?outputs:events)[subject.currentIndex]
        return {kind:k, ref:x?x.id+" / "+(k===2?x.physical:x.code):"", from:fromAt.value, to:toAt.value, output:outputState.currentIndex}
    }
    function restoreFields(editor) {
        tabs.currentIndex=editor.tab
        if (editor.headerPending) {caseName.text=editor.name; endAt.value=editor.end}
        if (editor.samplePending) {
            const s=editor.sample
            sampleIndex=editor.sampleIndex
            inputChoice.currentIndex=inputs.findIndex(x=>x.id+" / "+x.physical===s.ref)
            sampleAt.value=s.at; sampleValue.value=s.n; sampleOffline.checked=s.offline
        }
        if (editor.expectationPending) {
            const e=editor.expectation
            expectIndex=editor.expectIndex; expectationKind.currentIndex=e.kind
            subject.currentIndex=(e.kind===2?outputs:events).findIndex(x=>x.id+" / "+(e.kind===2?x.physical:x.code)===e.ref)
            fromAt.value=e.from; toAt.value=e.to; outputState.currentIndex=e.output
        }
    }
    function keep() {
        if (service && epoch >= 0 && !unavailable)
            service.keepUiDraft("scenarios", epoch, {book:book, live:live, dirty:dirty, editing:rowEditing, selected:selected,
                editor:scenario ? {caseId:scenario.id, name:caseName.text, end:endAt.value, tab:tabs.currentIndex,
                    headerPending:caseName.text.trim()!==scenario.name || endAt.value!==scenario.endMs,
                    samplePending:samplePending, expectationPending:expectationPending,
                    sampleIndex:sampleIndex, expectIndex:expectIndex, sample:sampleFields(), expectation:expectationFields()} : null})
    }
    Component.onCompleted: load(true)
    Component.onDestruction: keep()
    Connections {
        target: page.service
        function onOfflineProjectChanged() {
            const next = page.service.scenarioContext()
            if (next.projectId !== page.context.projectId) page.load(true)
            else {
                page.context = next
                page.savedBinding = page.service.loadScenarioBook().binding || "empty"
                page.live = ({})
            }
        }
    }
    function select(index) {
        selected = index
        casePicker.currentIndex = index
        caseName.text = scenario ? scenario.name : ""
        endAt.value = scenario ? scenario.endMs : 0
        clearSample()
        clearExpectation()
    }
    function nextName() {
        let n = 1, name
        do { name = t("新工况") + " " + n++ } while (list.some(c => c.name === name))
        return name
    }
    function addCase() {
        if (unavailable || rowEditing || list.length >= context.maxCases) return
        const doc = copy(book), step = graph.scanMs || 100
        // Bounded local identifier, never used as a path; the visible name is editable.
        let n = 1
        while (list.some(c => c.id === "case-" + n)) ++n
        doc.cases.push({id:"case-" + n, name:nextName(), endMs:step * 10, samples:[], expectations:[]})
        book = doc; dirty = true; undo = null; select(list.length - 1)
        announce(true,t("新工况已加入，请填写输入和独立预期"))
    }
    function updateCase(value) {
        const doc = copy(book), valid = copy(live)
        doc.cases[selected] = value
        delete valid[value.id]
        book = doc; live = valid; dirty = true
        announce(true,t("工况已修改，请重新运行"))
    }
    function updateHeader() {
        if (!scenario) return
        const name = caseName.text.trim()
        if (!name || list.some((c,i) => i !== selected && c.name === name)) {
            announce(false,t("请填写不重复的工况名")); return
        }
        const v = copy(scenario)
        v.name = name; v.endMs = endAt.value
        updateCase(v)
        caseName.text = name
    }
    function removeCase() {
        if (!scenario || rowEditing) return
        const doc = copy(book), valid = copy(live)
        undo = {caseData:copy(scenario), index:selected, report:report ? copy(report) : null}
        doc.cases.splice(selected, 1)
        delete valid[scenario.id]
        delete doc.reports[scenario.id]
        book = doc; live = valid; dirty = true; select(Math.min(selected, list.length - 1))
        announce(true,t("已移除工况；保存前可撤销"))
    }
    function undoRemove() {
        if (!undo || rowEditing) return
        const doc = copy(book), old = undo
        doc.cases.splice(old.index, 0, old.caseData)
        if (old.report) doc.reports[old.caseData.id] = old.report
        book = doc; dirty = true; undo = null; select(old.index)
    }
    function clearSample() {
        sampleIndex = -1
        sampleAt.value = 0; sampleValue.value = 0; sampleOffline.checked = false
        inputChoice.currentIndex = inputs.length ? 0 : -1
        sampleNotice = ""; sampleBase = JSON.stringify(sampleFields())
    }
    function editSample(index) {
        if (!scenario) return
        const row = scenario.samples[index]
        sampleIndex = index
        inputChoice.currentIndex = inputs.findIndex(x => x.id === row.input && x.physical === row.physical)
        sampleAt.value = row.timeMs; sampleValue.value = row.value === null ? 0 : row.value
        sampleOffline.checked = row.value === null
    }
    function putSample() {
        if (!scenario || inputChoice.currentIndex < 0) return
        const input = inputs[inputChoice.currentIndex], s = copy(scenario)
        const row = {timeMs:sampleAt.value, input:input.id, physical:input.physical, value:sampleOffline.checked ? null : sampleValue.value}
        if (row.timeMs > s.endMs || row.timeMs % graph.scanMs !== 0) {
            sampleNotice=t("时刻必须在结束时间内，并与扫描周期对齐");return
        }
        if (input.kind==="digital" && row.value!==null && row.value!==0 && row.value!==1) {
            sampleNotice=t("数字输入只能填 0、1 或离线");return
        }
        if (s.samples.some((x,i) => i !== sampleIndex && x.timeMs === row.timeMs && x.input === row.input)) {
            sampleNotice=t("同一输入在同一时刻只能写一次"); return
        }
        if (sampleIndex < 0) s.samples.push(row); else s.samples[sampleIndex] = row
        // Preserve author order for simultaneous samples on distinct inputs.
        s.samples.sort((a,b) => a.timeMs - b.timeMs)
        updateCase(s); clearSample()
    }
    function removeSample(index) {
        const s = copy(scenario); s.samples.splice(index,1); updateCase(s); clearSample()
    }
    function clearExpectation() {
        expectIndex = -1; expectationKind.currentIndex = 0
        fromAt.value = 0; toAt.value = scenario ? scenario.endMs : 0
        outputState.currentIndex = 0
        subject.currentIndex = events.length ? 0 : -1
        expectationNotice = ""; expectationBase = JSON.stringify(expectationFields())
    }
    function chooseSubject(kind) {
        const items = kind === 2 ? outputs : events
        subject.currentIndex = items.length ? 0 : -1
    }
    function editExpectation(index) {
        const row = scenario.expectations[index]
        expectIndex = index
        expectationKind.currentIndex = row.kind === "output" ? 2 : row.kind === "absent" ? 1 : 0
        if (row.kind === "output") {
            subject.currentIndex = outputs.findIndex(x => x.id === row.subject)
            outputState.currentIndex = row.on ? 0 : 1
        } else {
            subject.currentIndex = events.findIndex(x => x.id === row.subject && x.code === row.code)
            fromAt.value = row.fromMs; toAt.value = row.toMs
        }
    }
    function putExpectation() {
        if (!scenario || subject.currentIndex < 0) return
        const s = copy(scenario), k = expectationKind.currentIndex, item = (k === 2 ? outputs : events)[subject.currentIndex]
        const row = k === 2 ? {kind:"output", subject:item.id, on:outputState.currentIndex === 0} :
            {kind:k === 0 ? "occurs" : "absent", subject:item.id, code:item.code, fromMs:fromAt.value, toMs:toAt.value}
        if (k !== 2 && (row.fromMs > row.toMs || row.toMs > s.endMs)) {
            expectationNotice=t("起点不能晚于终点，终点不能超过工况结束时间");return
        }
        if (expectIndex < 0) s.expectations.push(row); else s.expectations[expectIndex] = row
        updateCase(s); clearExpectation()
    }
    function removeExpectation(index) {
        const s = copy(scenario); s.expectations.splice(index,1); updateCase(s); clearExpectation()
    }
    function expectationText(e) {
        if (e.kind === "output") return t("结束时") + " · " + e.subject + " → " + (e.on ? t("开启") : t("关闭"))
        return "[" + e.fromMs + ", " + e.toMs + "] ms · " + (e.kind === "absent" ? t("不得出现") : t("至少出现一次"))
                + " · " + e.subject + " / " + e.code
    }
    function save() {
        if (rowEditing || unavailable) return false
        const r = service.saveScenarioBook(book, needsBinding)
        if (r.ok) { dirty = false; undo = null; savedBinding = r.binding }
        announce(r.ok,r.ok ? t("已保存工况及证据到本机，未改工程文件") : r.error)
        return r.ok
    }
    function run(all) {
        if (!canRun || rowEditing || (!all && !scenario)) return
        const r = service.runScenarioBook(book, all ? "" : scenario.id)
        if (!r.ok) { announce(false,r.error); return }
        const doc = copy(book), valid = copy(live)
        Object.keys(r.reports).forEach(id => { doc.reports[id] = r.reports[id]; valid[id] = true })
        book = doc; live = valid; dirty = true
        announce(true,t("离线工况已运行；逐条查看结论"))
        if (all) {
            for (const status of ["fail", "unknown"]) {
                const index = list.findIndex(c => doc.reports[c.id]?.status === status)
                if (index >= 0) { select(index); break }
            }
        }
        tabs.currentIndex = 2
        // The selected failing case and its results change the layout. Wait for
        // the result panel and Flickable extent to settle before positioning it.
        revealResult.restart()
    }

    Timer {
        id: revealResult
        interval: 80
        onTriggered: if (tabs.currentIndex === 2 && verdictLabel.visible) page.reveal(verdictLabel)
    }

    Timer {
        id: revealScan
        interval: 80
        property bool showSteps: false
        onTriggered: if (tabs.currentIndex === 3) page.reveal(showSteps ? scanPane.stepAnchor : scanPane.controlAnchor)
    }

    PageHeader { service:page.service; parentLabel:page.t("工程配置"); parentPage:"engineering"; pageTitle:page.t("验收工况") }
    SectionCard {
        Layout.fillWidth: true
        title: page.t("离线工况包")
        glyph: "log"
        Text {
            objectName:"scenarioContextLabel"; Layout.fillWidth:true; wrapMode:Text.Wrap; textFormat:Text.PlainText
            color:WorkbenchStyle.ink; font.pixelSize:14
            text: (page.context.name || "—") + "  ·  " + (page.context.projectId || "—")
                + "  ·  " + page.t("图版本") + " " + (page.context.graphSha256 || "—").slice(0, 12)
        }
        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.t("只复跑已应用的本地流程，不连接设备，不改变工程镜像。重新打开同一离线工程会读取本机工况包。") }
        NoticeBanner {
            objectName:"scenarioBindingWarning"; Layout.fillWidth:true; visible:page.needsBinding; kind:"warning"
            text:page.savedBinding==="legacy"
                ? page.t("旧工况没有版本记录。先核对当前工程和映射，再明确绑定并保存，才能交接。")
                : page.t("本机工况原属其他工程版本。先核对改动和映射；确认后才能绑定当前版本并交接。")
        }
        NoticeBanner { objectName:"scenarioDraftWarning"; Layout.fillWidth:true; visible:!!page.context.graphDraftPending; kind:"warning"
            text:page.t("流程图有未应用改动。旧结果不能使用，请先应用或撤销流程草稿。") }
        Flow {
            Layout.fillWidth:true; spacing:8
            WorkbenchButton { objectName:"scenarioSave"; text:page.t(page.needsBinding?"绑定当前版本并保存":"保存工况"); primary:true
                disabled:page.unavailable || (!page.dirty && !page.needsBinding) || page.rowEditing; onClicked:page.save() }
            WorkbenchButton { objectName:"scenarioReload"; text:page.t("读取已保存"); disabled:page.dirty || page.rowEditing; onClicked:page.load(false) }
            WorkbenchButton { objectName:"scenarioRunOne"; text:page.t("运行当前"); disabled:!page.canRun || !page.scenario || page.rowEditing; onClicked:page.run(false) }
            WorkbenchButton { objectName:"scenarioRunAll"; text:page.t("运行整组"); disabled:!page.canRun || page.rowEditing; onClicked:page.run(true) }
        }
        Text { objectName:"scenarioSummary"; Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.t("通过")+" "+page.summary.pass+"   ·   "+page.t("失败")+" "+page.summary.fail+"   ·   "
                 +page.t("无法判定")+" "+page.summary.unknown+"   ·   "+page.t("待运行")+" "+page.summary.pending }
        Text { objectName:"scenarioNotice"; Layout.fillWidth:true; visible:page.notice!==""; wrapMode:Text.Wrap; textFormat:Text.PlainText
            color:page.rejected?WorkbenchStyle.danger:WorkbenchStyle.muted; text:page.notice }
        Text { Layout.fillWidth:true; visible:page.rowEditing; color:WorkbenchStyle.ink; wrapMode:Text.Wrap
            text:page.t("请先应用或取消编辑，再保存或运行。") }
    }
    SectionCard {
        Layout.fillWidth:true
        title:page.t("工况")
        glyph:"folder"
        RowLayout {
            Layout.fillWidth:true
            WorkbenchComboBox {
                id:casePicker; objectName:"scenarioPick"; Layout.fillWidth:true
                Accessible.name:page.t("选择工况"); model:page.list.map(c => c.name+" · "+page.activeLabel(c))
                enabled:!page.rowEditing; onActivated:index => page.select(index)
            }
            WorkbenchButton { objectName:"scenarioAdd"; text:page.t("新加工况")
                disabled:page.unavailable || page.rowEditing || page.list.length >= page.context.maxCases; onClicked:page.addCase() }
            WorkbenchButton { objectName:"scenarioDelete"; text:page.t("移除工况"); danger:true
                disabled:!page.scenario || page.rowEditing; onClicked:page.removeCase() }
            WorkbenchButton { objectName:"scenarioUndoDelete"; visible:!!page.undo; text:page.t("撤销移除")
                disabled:page.rowEditing; onClicked:page.undoRemove() }
        }
        Text { visible:!page.scenario; Layout.fillWidth:true; wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:page.t("还没有工况。新建工况后，先列虚拟输入，再写预期。") }
        GridLayout {
            visible:!!page.scenario; Layout.fillWidth:true; columns:2
            Text { text:page.t("工况名称"); color:WorkbenchStyle.ink }
            FluTextBox { id:caseName; objectName:"scenarioName"; Layout.fillWidth:true; maximumLength:64; Accessible.name:page.t("工况名称") }
            Text { text:page.t("结束时间（ms）"); color:WorkbenchStyle.ink }
            FluSpinBox { id:endAt; objectName:"scenarioEndMs"; from:0; to:10000000; editable:true; Accessible.name:page.t("结束时间（ms）") }
        }
        Flow {
            visible:!!page.scenario && (caseName.text.trim() !== page.scenario.name || endAt.value !== page.scenario.endMs)
            Layout.fillWidth:true; spacing:8
            WorkbenchButton { objectName:"scenarioApplyCase"; text:page.t("应用名称和时间"); onClicked:page.updateHeader() }
            WorkbenchButton { objectName:"scenarioCancelCase"; text:page.t("取消编辑"); onClicked:{caseName.text=page.scenario.name; endAt.value=page.scenario.endMs} }
        }
    }
    SectionCard {
        visible:!!page.scenario; Layout.fillWidth:true
        title:page.t("工况内容")
        glyph:"flow"
        TabBar {
            id:tabs; objectName:"scenarioTabs"; Layout.fillWidth:true
            background:Rectangle { color:WorkbenchStyle.surface; radius:6 }
            Repeater {
                model:[page.t("输入轨迹"),page.t("预期"),page.t("结果"),page.t("逐拍诊断")]
                TabButton {
                    id:tab
                    required property string modelData
                    required property int index
                    objectName:index===3?"scenarioScanTab":""
                    text:modelData; horizontalPadding:14
                    background:Rectangle {
                        radius:4; color:tab.checked?WorkbenchStyle.tint:WorkbenchStyle.surface
                        border.color:tab.visualFocus?WorkbenchStyle.accent:WorkbenchStyle.line
                    }
                    contentItem:Text { text:tab.text; color:WorkbenchStyle.ink; horizontalAlignment:Text.AlignHCenter; verticalAlignment:Text.AlignVCenter }
                }
            }
        }
        ColumnLayout {
            visible:tabs.currentIndex===0; Layout.fillWidth:true; spacing:10
            Text {
                Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
                text:page.t("时刻需与扫描周期对齐。选“离线”表示该样本无效；同一时刻可为不同输入写样本。")
                    + "  " + page.t("扫描周期")+" "+(page.graph.scanMs||"—")+" ms"
            }
            GridLayout {
                Layout.fillWidth:true; columns:2
                Text { text:page.t("输入与映射"); color:WorkbenchStyle.ink }
                WorkbenchComboBox { id:inputChoice; objectName:"scenarioInput"; Layout.fillWidth:true; Accessible.name:page.t("输入与映射")
                    model:page.inputs.map(x=>x.id+"  ·  "+x.physical+"  ·  "+(x.kind==="digital"?page.t("数字 0 / 1"):page.t("数值"))) }
                Text { text:page.t("时刻（ms）"); color:WorkbenchStyle.ink }
                FluSpinBox { id:sampleAt; objectName:"scenarioSampleAt"; from:0; to:10000000; editable:true; Accessible.name:page.t("输入时刻（ms）") }
                Text { text:page.t("样本值"); color:WorkbenchStyle.ink }
                RowLayout {
                    FluSpinBox { id:sampleValue; objectName:"scenarioSampleValue"; from:-1000000; to:1000000; editable:true
                        enabled:!sampleOffline.checked; Accessible.name:page.t("样本值") }
                    FluCheckBox { id:sampleOffline; objectName:"scenarioSampleOffline"; text:page.t("离线") }
                }
            }
            Flow {
                Layout.fillWidth:true; spacing:8
                WorkbenchButton { objectName:"scenarioPutSample"; text:page.t(page.sampleIndex<0?"加入样本":"保存修改")
                    disabled:!page.scenario || inputChoice.currentIndex<0 || (page.sampleIndex<0 && page.scenario.samples.length>=page.context.maxSamples)
                    onClicked:page.putSample() }
                WorkbenchButton { objectName:"scenarioCancelSample"; visible:page.samplePending; text:page.t("取消编辑"); onClicked:page.clearSample() }
            }
            NoticeBanner { objectName:"scenarioSampleError"; visible:page.sampleNotice!==""; Layout.fillWidth:true; kind:"warning"; text:page.sampleNotice }
            ListView {
                id:samples; objectName:"scenarioSamples"; Layout.fillWidth:true
                implicitHeight:Math.min(count*39,234); clip:true
                model:page.scenario?page.scenario.samples:[]
                ScrollBar.vertical:ScrollBar {}
                delegate: RowLayout {
                    required property int index
                    required property var modelData
                    width:samples.width-12; height:39
                    Text { Layout.fillWidth:true; elide:Text.ElideRight; color:WorkbenchStyle.ink; textFormat:Text.PlainText
                        text:modelData.timeMs+" ms · "+modelData.input+" / "+modelData.physical+" → "+(modelData.value===null?page.t("离线"):modelData.value) }
                    WorkbenchButton { objectName:"scenarioEditSample"+index; text:page.t("编辑"); onClicked:page.editSample(index) }
                    WorkbenchButton { objectName:"scenarioDeleteSample"+index; text:page.t("移除"); danger:true; onClicked:page.removeSample(index) }
                }
            }
        }
        ColumnLayout {
            visible:tabs.currentIndex===1; Layout.fillWidth:true; spacing:10
            Text { Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
                text:page.t("从需求写预期，不从回放生成。时间窗含起止两端；要禁止全程，填 0 到结束时间。") }
            GridLayout {
                Layout.fillWidth:true; columns:2
                Text { text:page.t("预期类型"); color:WorkbenchStyle.ink }
                WorkbenchComboBox { id:expectationKind; objectName:"scenarioExpectationKind"; Accessible.name:page.t("预期类型")
                    model:[page.t("窗口内至少出现一次"),page.t("窗口内不得出现"),page.t("最终输出状态")]
                    onActivated:index => page.chooseSubject(index) }
                Text { text:expectationKind.currentIndex===2?page.t("逻辑输出"):page.t("动作和事件代码"); color:WorkbenchStyle.ink }
                WorkbenchComboBox { id:subject; objectName:"scenarioExpectationSubject"; Layout.fillWidth:true; Accessible.name:page.t("动作、事件代码或逻辑输出")
                    model:expectationKind.currentIndex===2?page.outputs.map(x=>x.id+"  ·  "+x.physical):page.events.map(x=>x.id+"  ·  "+x.code) }
                Text { visible:expectationKind.currentIndex!==2; text:page.t("起点 / 终点（ms）"); color:WorkbenchStyle.ink }
                RowLayout {
                    visible:expectationKind.currentIndex!==2; Layout.fillWidth:true
                    FluSpinBox { id:fromAt; objectName:"scenarioFromMs"; from:0; to:10000000; editable:true; Accessible.name:page.t("窗口起点（ms）") }
                    FluSpinBox { id:toAt; objectName:"scenarioToMs"; from:0; to:10000000; editable:true; Accessible.name:page.t("窗口终点（ms）") }
                    WorkbenchButton { objectName:"scenarioUseEnd"; text:page.t("用结束时间"); onClicked:toAt.value=page.scenario.endMs }
                }
                Text { visible:expectationKind.currentIndex===2; text:page.t("最终状态"); color:WorkbenchStyle.ink }
                WorkbenchComboBox { id:outputState; objectName:"scenarioOutputState"; visible:expectationKind.currentIndex===2
                    Accessible.name:page.t("最终状态"); model:[page.t("开启"),page.t("关闭")] }
            }
            Flow {
                Layout.fillWidth:true; spacing:8
                WorkbenchButton { objectName:"scenarioPutExpectation"; text:page.t(page.expectIndex<0?"加入预期":"保存修改")
                    disabled:!page.scenario || subject.currentIndex<0 || (page.expectIndex<0 && page.scenario.expectations.length>=page.context.maxExpectations)
                    onClicked:page.putExpectation() }
                WorkbenchButton { objectName:"scenarioCancelExpectation"; visible:page.expectationPending; text:page.t("取消编辑"); onClicked:page.clearExpectation() }
            }
            NoticeBanner { objectName:"scenarioExpectationError"; visible:page.expectationNotice!==""; Layout.fillWidth:true; kind:"warning"; text:page.expectationNotice }
            ListView {
                id:expectationList; objectName:"scenarioExpectations"; Layout.fillWidth:true
                implicitHeight:Math.min(count*39,234); clip:true
                model:page.scenario?page.scenario.expectations:[]
                ScrollBar.vertical:ScrollBar {}
                delegate: RowLayout {
                    required property int index
                    required property var modelData
                    width:expectationList.width-12; height:39
                    Text { Layout.fillWidth:true; elide:Text.ElideRight; textFormat:Text.PlainText; color:WorkbenchStyle.ink; text:page.expectationText(modelData) }
                    WorkbenchButton { objectName:"scenarioEditExpectation"+index; text:page.t("编辑"); onClicked:page.editExpectation(index) }
                    WorkbenchButton { objectName:"scenarioDeleteExpectation"+index; text:page.t("移除"); danger:true; onClicked:page.removeExpectation(index) }
                }
            }
        }
        ColumnLayout {
            visible:tabs.currentIndex===2; Layout.fillWidth:true; spacing:10
            readonly property var current: page.report || ({})
            readonly property bool latest: page.fresh && !page.rowEditing
            Text { id:verdictLabel; objectName:"scenarioVerdict"; Layout.fillWidth:true; wrapMode:Text.Wrap; font.pixelSize:17; font.weight:Font.DemiBold
                text:parent.latest?page.stateText(parent.current.status):page.report?page.t("历史结果 · 待重跑"):page.t("尚未运行")
                color:parent.latest && parent.current.status==="fail"?WorkbenchStyle.danger:parent.latest && parent.current.status==="pass"?WorkbenchStyle.good:WorkbenchStyle.ink }
            Text { objectName:"scenarioResultProvenance"; Layout.fillWidth:true; visible:!!page.report; wrapMode:Text.Wrap; textFormat:Text.PlainText; color:WorkbenchStyle.muted
                text:page.report? page.t("记录时间")+" "+page.report.utc+"  ·  "+page.t("工程版本")+" "+page.report.projectSha256.slice(0,12)
                    +"  ·  "+page.t("图版本")+" "+page.report.graphSha256.slice(0,12)+"  ·  "+page.t("工况版本")+" "+page.report.caseSha256.slice(0,12):"" }
            WorkbenchButton {
                objectName:"scenarioOpenScan"; text:page.t("检查当前工况")
                onClicked:{tabs.currentIndex=3; revealScan.showSteps=false; revealScan.restart()}
            }
            NoticeBanner { objectName:"scenarioRunReason"; Layout.fillWidth:true; kind:"warning"; visible:!!page.report && !!page.report.reason
                text:page.report?(page.report.reason +(page.report.location?" · "+page.report.location:"")):"" }
            Text { objectName:"scenarioCoverage"; Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
                visible:!!page.report && page.report.omittedRecords > 0
                text:page.report?page.t("日志截断，未覆盖的时间窗不得用来证明事件未发生")+" · "+page.report.omittedRecords:"" }
            Text { objectName:"scenarioFirstDifference"; Layout.fillWidth:true; wrapMode:Text.Wrap; textFormat:Text.PlainText; color:WorkbenchStyle.ink
                visible:!!page.report && page.report.first >= 0
                text:visible?page.t("首个差异")+" #"+(page.report.first+1)+" · "+page.report.checks[page.report.first].expected
                    +"  /  "+page.report.checks[page.report.first].actual
                    +(page.report.checks[page.report.first].timeMs!==null?" · "+page.report.checks[page.report.first].timeMs+" ms":""):"" }
            Repeater {
                model:page.report?page.report.checks:[]
                delegate: Rectangle {
                    required property int index
                    required property var modelData
                    Layout.fillWidth:true; implicitHeight:resultRow.implicitHeight+18; radius:5
                    color:WorkbenchStyle.surface; border.color:WorkbenchStyle.line
                    ColumnLayout {
                        id:resultRow
                        x:10; y:9; width:parent.width-20; spacing:5
                        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; textFormat:Text.PlainText; color:WorkbenchStyle.ink; font.weight:Font.DemiBold
                            text:"#"+(index+1)+"  "+page.stateText(modelData.status)+"  ·  "+modelData.expected }
                        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; textFormat:Text.PlainText; color:WorkbenchStyle.muted
                            text:modelData.actual+(modelData.timeMs!==null?"  ·  "+modelData.timeMs+" ms":"") }
                    }
                }
            }
        }
        ScenarioScanPane {
            id: scanPane
            visible: tabs.currentIndex === 3; Layout.fillWidth: true
            service: page.service; context: page.context; book: page.book
            selectedCase: page.scenario
            canInspect: page.canRun && !page.rowEditing
            draftPending: page.dirty
            onInspected: {revealScan.showSteps=true; revealScan.restart()}
        }
    }
}
