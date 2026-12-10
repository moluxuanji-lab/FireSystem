pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as Controls
import "../components"

SectionCard {
    id: pane
    objectName: "handoffReplayPane"
    required property var service
    required property var review
    required property bool stale
    signal revealRequested(Item item)
    signal receiptRequested()

    readonly property var cases: review.replayCases || []
    readonly property var result: review.replay || ({})
    readonly property string status: result.status || ""
    readonly property var selected: cases.find(c=>c.id===review.replayCaseId) || null
    readonly property bool hasResult: !!result.caseId
    title: t("同工况复跑")
    glyph: "play"

    function revealOutcome() { revealRequested(outcome) }
    function t(k) { return service ? service.i18n.t(k, service.i18n.revision) : k }
    function verdict(s) {
        return t(({pass:"通过",fail:"失败",unknown:"无法判定",incompatible:"不可比",same:"已观察的预期证据相同",
                  different:"已观察到预期证据差异",unavailable:"未运行"})[s] || "未运行")
    }
    function time(ms) {
        return typeof ms==="number" && ms>=0 ? ms+" ms" : ""
    }
    function expected(e) {
        if(e.kind==="output") return t("终态逻辑输出")+" "+e.subject+" · "+t(e.on?"应开启":"应关闭")
        return t(e.kind==="occurs"?"时间窗内必须出现":"时间窗内不得出现")+" "+e.subject+" · "+e.code
               +"  ["+time(e.fromMs)+", "+time(e.toMs)+"]"
    }
    function observation(c) {
        const when=time(c?.timeMs)
        return verdict(c?.status)+" · "+(c?.actual || t("此侧没有这项观测"))+(when?" · "+when:"")
    }
    function summary() {
        if(stale) return t("交接包已变更，先重新选择并检查；旧复跑结果已撤下。")
        if(status==="unavailable") return result.reason || verdict(status)
        if(!hasResult)
            return review.canCompare && !cases.length ? t("左侧基准包没有可复跑的工况。")
                : t("检查两份包后，选择左侧的一条工况。")
        const differences=result.differenceCount
        if(status==="incompatible")
            return t("至少一侧无法按原样运行；只显示已取得的证据。")
                    +(differences>0?" "+differences+" "+t("项已观察差异。"):"")
        if(status==="unknown")
            return t("证据不完整，不能判定两侧相同。")
                    +(differences>0?" "+differences+" "+t("项已观察差异。"):"")
        if(status==="different") return t("已观察到预期证据差异")+" · "+differences+" "+t("项")
        return t("此工况的预期证据相同。不代表完整行为相同。")
    }
    Text {
        Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.Wrap
        color:WorkbenchStyle.muted
        text:pane.t("两侧使用同一份左侧输入和预期；不采用右侧的同名工况。只做离线验证，不导入、不保存、不部署。")
    }
    Text {
        Layout.fillWidth:true; color:WorkbenchStyle.ink
        text:pane.t("左侧基准包的工况")
    }
    WorkbenchComboBox {
        id:caseBox
        objectName:"handoffReplayCase"
        Layout.fillWidth:true; Layout.maximumWidth:490
        enabled:pane.cases.length>0
        model:pane.cases
        textRole:"name"
        currentIndex:pane.cases.findIndex(c=>c.id===pane.review.replayCaseId)
        displayText:pane.selected ? pane.selected.name+" · "+pane.selected.id : pane.t("选择一条工况")
        // A bundle's name is data, not QML rich text, even in the popup.
        contentItem:Text {
            objectName:"handoffReplayCaseDisplay"
            text:caseBox.displayText; textFormat:Text.PlainText
            verticalAlignment:Text.AlignVCenter; elide:Text.ElideRight
            font:caseBox.font; color:WorkbenchStyle.ink
        }
        delegate:Controls.ItemDelegate {
            id:option
            required property int index
            required property var modelData
            width:caseBox.width
            highlighted:caseBox.highlightedIndex===index
            hoverEnabled:true
            background:Rectangle {
                objectName:"handoffReplayCaseOptionBackground"
                color:option.highlighted ? WorkbenchStyle.tint
                     : option.hovered ? WorkbenchStyle.hover : WorkbenchStyle.panel
                Rectangle {
                    anchors.left:parent.left; anchors.verticalCenter:parent.verticalCenter
                    height:parent.height*0.55; width:3; radius:1
                    visible:option.highlighted
                    color:WorkbenchStyle.accent
                }
            }
            Accessible.name:option.modelData.name
            contentItem:Text {
                objectName:"handoffReplayCaseOption"
                text:option.modelData.name; textFormat:Text.PlainText
                verticalAlignment:Text.AlignVCenter; elide:Text.ElideRight
                font:caseBox.font; color:WorkbenchStyle.ink
            }
        }
        Accessible.name:pane.t("左侧基准包的工况")
        onActivated:index=>pane.service.selectHandoffReplayCase(pane.cases[index].id)
    }
    Text {
        objectName:"handoffReplaySelected"
        Layout.fillWidth:true; visible:!!pane.selected
        textFormat:Text.PlainText; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
        text:pane.selected ? pane.t("结束时刻")+" "+pane.time(pane.selected.endMs)+" · "+pane.selected.sampleCount
                             +" "+pane.t("条样本")+" · "+pane.selected.expectationCount+" "+pane.t("项预期") : ""
    }
    WorkbenchButton {
        objectName:"handoffReplayRun"; primary:true
        text:pane.t("两份包分别复跑"); disabled:!pane.review.canReplay
        onClicked:{
            pane.service.replayHandoffReviewCases()
            pane.revealRequested(outcome)
        }
    }
    WorkbenchButton {
        objectName:"handoffReplayGoToReceipt"
        text:pane.t("双版本验收凭条")
        onClicked:pane.receiptRequested()
    }
    NoticeBanner {
        id:outcome
        objectName:"handoffReplayOutcome"; Layout.fillWidth:true
        kind:pane.stale || ["unknown","incompatible","unavailable"].includes(pane.status) ? "warning" : "info"
        text:pane.summary()
    }
    Text {
        objectName:"handoffReplayCaseIdentity"
        Layout.fillWidth:true; visible:pane.hasResult
        textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.muted
        text:pane.hasResult ? pane.result.caseName+" · "+pane.result.caseId+"\n"+pane.t("同一工况 SHA-256")+" "+pane.result.caseSha256 : ""
    }
    GridLayout {
        Layout.fillWidth:true; visible:pane.hasResult
        columns:2; columnSpacing:12
        Repeater {
            model:pane.hasResult ? [pane.result.left,pane.result.right] : []
            delegate:ColumnLayout {
                id:side
                required property int index
                required property var modelData
                objectName:index===0?"handoffReplayLeft":"handoffReplayRight"
                Layout.fillWidth:true; Layout.preferredWidth:1; Layout.alignment:Qt.AlignTop; spacing:5
                Text {
                    objectName:side.index===0?"handoffReplayLeftVerdict":"handoffReplayRightVerdict"
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.Wrap
                    color:WorkbenchStyle.ink; font.weight:Font.DemiBold
                    text:pane.t(side.index===0?"基准包":"候选包")+" · "+pane.verdict(side.modelData.status)
                }
                Text {
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.ink
                    text:side.modelData.projectName+" · "+side.modelData.projectId
                         +" · "+pane.t("扫描周期")+" "+pane.time(side.modelData.scanMs)
                         +"\n"+pane.t("文件摘要")+" "+(side.modelData.fileSha256||"").slice(0,16)+"…"
                }
                Text {
                    objectName:side.index===0?"handoffReplayLeftEvidence":"handoffReplayRightEvidence"
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.muted
                    text:{
                        const d=side.modelData
                        if(d.status==="incompatible") return (d.reason||"")+(d.location?" · "+d.location:"")
                        const until=pane.time(d.observedThroughMs)
                        return (d.executionComplete?pane.t("复跑完成"):pane.t("复跑未完整执行"))
                             +" · "+pane.t(d.evidenceComplete?"证据完整":"证据不完整")
                             +(until?" · "+pane.t("完整观测至")+" "+until:"")
                             +(d.omittedRecords>0?" · "+pane.t("省略")+d.omittedRecords+pane.t("条记录"):"")
                             +(d.reason?"\n"+d.reason+(d.location?" · "+d.location:""):"")
                    }
                }
            }
        }
    }
    Text {
        Layout.fillWidth:true; visible:pane.hasResult; textFormat:Text.PlainText; wrapMode:Text.Wrap
        color:WorkbenchStyle.muted
        text:pane.t("下面逐项比较预期的结论、观察内容和时刻，不比较整条轨迹。输出预期只判断逻辑输出，不代表接线或现场等效。")
    }
    Repeater {
        model:pane.hasResult ? pane.result.assertions : []
        delegate:ColumnLayout {
            id:record
            required property var modelData
            objectName:"handoffReplayAssertion"+modelData.number
            Layout.fillWidth:true; spacing:5
            Rectangle { Layout.fillWidth:true; Layout.preferredHeight:1; color:WorkbenchStyle.line }
            Text {
                objectName:"handoffReplayAssertionTitle"
                Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                color:WorkbenchStyle.ink; font.weight:Font.DemiBold
                text:record.modelData.number+". "+pane.expected(record.modelData.assertion)+" · "+pane.verdict(record.modelData.change)
            }
            GridLayout {
                Layout.fillWidth:true; columns:2; columnSpacing:12
                Repeater {
                    model:[
                        [pane.t("基准包"),record.modelData.left,record.modelData.leftPhysical],
                        [pane.t("候选包"),record.modelData.right,record.modelData.rightPhysical]]
                    delegate:Text {
                        id:obs
                        required property int index
                        required property var modelData
                        objectName:index===0?"handoffReplayAssertionLeft":"handoffReplayAssertionRight"
                        Layout.fillWidth:true; Layout.preferredWidth:1; Layout.alignment:Qt.AlignTop
                        textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.ink
                        text:obs.modelData[0]+" · "+pane.observation(obs.modelData[1])
                            +(record.modelData.assertion.kind==="output"
                              ?"\n"+pane.t("此侧虚拟通道")+" · "+(obs.modelData[2]||"—"):"")
                    }
                }
            }
        }
    }
}
