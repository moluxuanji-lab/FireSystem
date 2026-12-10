pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Dialogs
import QtQuick.Layouts
import "../components"

SectionCard {
    id:pane
    objectName:"replayReceiptPane"
    required property var service
    required property var review
    signal revealRequested(Item item)

    readonly property var receipt:review.receipt || ({})
    readonly property var recorded:receipt.recorded || ({})
    readonly property var verification:receipt.verification || ({})
    readonly property var rerun:verification.rerun || ({})
    readonly property bool hasRecord:!!recorded.caseId && !receipt.error
    property string saveState:""
    property string savedName:""
    property bool saveFailed:false

    title:t("双版本验收凭条")
    glyph:"document"

    function t(k) {return service ? service.i18n.t(k,service.i18n.revision) : k}
    function sideVerdict(key) {
        return t(({pass:"通过",fail:"失败",unknown:"无法判定",incompatible:"不可比",notObserved:"未观察"})[key] || "未复核")
    }
    function pairVerdict(key) {
        return t(({same:"两侧预期证据相同",different:"已观察差异",unknown:"证据不完整",incompatible:"两侧不可比"})[key] || "未运行")
    }
    function verifyTitle() {
        if(receipt.error) return receipt.error
        if(!hasRecord) return t("请打开一张凭条。打开仅查看历史，不会运行或导入工程。")
        switch(verification.status) {
        case "matched": return t("与凭条记录一致。只是复现了原观测，不表示工况通过。")
        case "different": return t("与凭条记录不同。请看首个差异。")
        case "unverifiable":return verification.reason || t("无法复核全部记录，原证据不足。")
        default:return t("历史凭条 · 未复核。请在上方按顺序选择两份原包，再点击复核。")
        }
    }
    function differenceLabel(location) {
        const row=/^observations\[(\d+)\]$/.exec(location)
        if(row)return t("第")+" "+row[1]+" "+t("项预期")
        const side=location.startsWith("left.")?t("左侧原包")+" · "
                 :location.startsWith("right.")?t("右侧原包")+" · ":""
        const key=location.split(".").pop()
        const label=({status:"结论",executionComplete:"复跑完整性",evidenceComplete:"证据完整性",
            observedThroughMs:"完整观察范围",omittedRecords:"省略条数",detailSha256:"观察原因摘要",
            observations:"预期项目",caseId:"工况标识",caseSha256:"工况摘要",scanMs:"扫描周期",
            fileSha256:"文件摘要",projectId:"工程标识",endMs:"结束时刻",sampleCount:"样本数量"})[key]
        return side+t(label||"记录内容")
    }
    function resultSummary(model) {
        return sideVerdict(model.status) + " · " + t(model.executionComplete?"复跑完整":"复跑不完整")
                + " · " + t(model.evidenceComplete?"证据完整":"证据不完整")
                +(model.observedThroughMs>=0?" · "+t("完整观察到")+" "+model.observedThroughMs+"\u00a0ms":"")
                +(model.omittedRecords>0?" · "+t("省略")+" "+model.omittedRecords+" "+t("条"):"")
    }
    function observed(model) {
        const seen=t(({eventObserved:"观察到事件",eventOutside:"仅在窗外观察到事件",notInWindow:"未在时间窗内观察到事件",
            outputOn:"逻辑终态开启",outputOff:"逻辑终态关闭",notObserved:"未观察",unresolved:"无法判定"})[model.observed]||"无观察")
        return sideVerdict(model.status)+" · "+seen+(typeof model.timeMs==="number"?" · "+model.timeMs+" ms":"")
    }
    function open(url) {
        service.openHandoffReplayReceipt(url)
        revealRequested(actionBar)
    }
    function save(url) {
        const r=service.saveHandoffReplayReceipt(url)
        saveFailed=!r.ok
        saveState=r.error || t("已创建新凭条。它不是通过证书，未修改工程或成绩。")
        savedName=r.ok?r.fileName:""
        revealRequested(actionBar)
    }
    FileDialog {
        id:savePicker;objectName:"replayReceiptSaveDialog"
        title:pane.t("另存为新的离线凭条")
        fileMode:FileDialog.SaveFile
        options:FileDialog.DontConfirmOverwrite
        defaultSuffix:"fsreceipt"
        nameFilters:["FireSystem (*.fsreceipt)"]
        onAccepted:pane.save(selectedFile)
        onRejected:{pane.saveState=pane.t("已取消，未写文件。");pane.savedName="";pane.saveFailed=false;pane.revealRequested(actionBar)}
    }
    FileDialog {
        id:openPicker;objectName:"replayReceiptOpenDialog"
        title:pane.t("打开历史凭条")
        fileMode:FileDialog.OpenFile
        nameFilters:["FireSystem (*.fsreceipt)"]
        onAccepted:pane.open(selectedFile)
        onRejected:{pane.service.clearHandoffReplayReceipt();pane.revealRequested(actionBar)}
    }
    Text {
        Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.Wrap
        color:WorkbenchStyle.muted
        text:pane.t("只带走摘要、两侧观测与记录完整性，不包含原包、工程数据、输入样本或本机路径。摘要不是签名，凭条不是审批或部署依据。")
    }
    Flow {
        id:actionBar
        objectName:"replayReceiptActionBar"
        Layout.fillWidth:true;spacing:7
        WorkbenchButton {
            objectName:"replayReceiptSave"
            text:pane.t("另存新凭条");disabled:!pane.review.canSaveReceipt
            onClicked:savePicker.open()
        }
        WorkbenchButton {
            objectName:"replayReceiptOpen"
            text:pane.t("打开历史凭条");primary:!pane.hasRecord
            onClicked:{pane.service.clearHandoffReplayReceipt();openPicker.open()}
        }
        WorkbenchButton {
            objectName:"replayReceiptVerify"
            text:pane.t("用两份原包复核");primary:pane.hasRecord
            disabled:!pane.receipt.canVerify
            onClicked:{pane.service.verifyHandoffReplayReceipt();pane.revealRequested(actionBar)}
        }
    }
    Text {
        Layout.fillWidth:true; visible:!!pane.review.replay?.caseId && !pane.review.canSaveReceipt
        textFormat:Text.PlainText; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
        text:pane.t("工况必须有至少一条已定义的预期，才能保存凭条。")
    }
    NoticeBanner {
        id:saveNote
        objectName:"replayReceiptSaveStatus"
        Layout.fillWidth:true;visible:pane.saveState!==""
        kind:pane.saveFailed?"warning":"info";text:pane.saveState
    }
    Text {
        Layout.fillWidth:true;visible:!!pane.savedName
        objectName:"replayReceiptSavedFile"
        textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted
        text:pane.savedName
    }
    NoticeBanner {
        id:outcome
        objectName:"replayReceiptOutcome"
        Layout.fillWidth:true
        kind:pane.receipt.error||["unverifiable","different"].includes(pane.verification.status)?"warning":"info"
        text:pane.verifyTitle()
    }
    Text {
        Layout.fillWidth:true;visible:pane.hasRecord;objectName:"replayReceiptIdentity"
        textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.ink
        text:pane.hasRecord?pane.receipt.fileName+"\n"+pane.t("左侧工况")+" "+pane.recorded.caseId
             +" · "+pane.t("SHA-256")+" "+pane.recorded.caseSha256+"\n"+pane.t("结束")
             +" "+pane.recorded.endMs+" ms · "+pane.recorded.sampleCount+" "+pane.t("条样本（仅数量）"):""
    }
    Text {
        Layout.fillWidth:true;visible:pane.hasRecord
        textFormat:Text.PlainText;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
        text:pane.hasRecord
             ?pane.t("凭条记载")+" · "+pane.pairVerdict(pane.recorded.status)
                +(pane.rerun.caseId?"\n"+pane.t("本次复跑")+" · "+pane.pairVerdict(pane.rerun.status):"")
                +(pane.verification.location && pane.verification.status==="different"
                    ?"\n"+pane.t("首个差异")+" · "+pane.differenceLabel(pane.verification.location):"")
             :""
    }
    GridLayout {
        Layout.fillWidth:true;visible:pane.hasRecord
        columns:2;columnSpacing:14
        Repeater {
            model:pane.hasRecord ? ["left","right"] : []
            delegate:ColumnLayout {
                id:source
                required property int index
                required property string modelData
                readonly property var storedSide:pane.recorded[modelData]
                readonly property var freshSide:pane.rerun[modelData]
                Layout.fillWidth:true;Layout.preferredWidth:1;Layout.alignment:Qt.AlignTop;spacing:5
                Text {
                    Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.ink;font.weight:Font.DemiBold
                    text:pane.t(source.index===0?"左侧原包":"右侧原包")+" · "+source.storedSide.projectId
                }
                Text {
                    Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.muted;text:pane.t("SHA-256")+" "+source.storedSide.fileSha256
                }
                Text {
                    objectName:source.index===0?"replayReceiptLeftRecord":"replayReceiptRightRecord"
                    Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.Wrap
                    color:WorkbenchStyle.ink;text:pane.t("原结论")+" · "+pane.resultSummary(source.storedSide)
                }
                Text {
                    objectName:source.index===0?"replayReceiptLeftRerun":"replayReceiptRightRerun"
                    Layout.fillWidth:true;visible:!!source.freshSide;textFormat:Text.PlainText;wrapMode:Text.Wrap
                    color:WorkbenchStyle.ink
                    text:source.freshSide?pane.t("本次复跑")+" · "+pane.resultSummary(source.freshSide):""
                }
            }
        }
    }
    Repeater {
        model:pane.hasRecord ? pane.recorded.observations : []
        delegate:ColumnLayout {
            id:line
            required property var modelData
            readonly property var comparable:pane.rerun.observations ? pane.rerun.observations[modelData.number-1] : null
            Layout.fillWidth:true;spacing:4
            Rectangle {Layout.fillWidth:true;Layout.preferredHeight:1;color:WorkbenchStyle.line}
            Text {
                Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.Wrap
                color:WorkbenchStyle.ink;font.weight:Font.DemiBold
                text:pane.t("预期")+" "+line.modelData.number+" · "+pane.t(line.modelData.kind==="output"?"逻辑终态"
                     :line.modelData.kind==="occurs"?"窗口内必须出现":"窗口内不得出现")
            }
            GridLayout {
                Layout.fillWidth:true;columns:2;columnSpacing:14
                Repeater {
                    model:["left","right"]
                    delegate:Text {
                        id:result
                        required property int index
                        required property string modelData
                        Layout.fillWidth:true;Layout.preferredWidth:1;Layout.alignment:Qt.AlignTop
                        textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted
                        text:pane.t(result.index===0?"左记录":"右记录")+" · "+pane.observed(line.modelData[result.modelData])
                             +(line.comparable?"\n"+pane.t("本次")+" · "+pane.observed(line.comparable[result.modelData]):"")
                    }
                }
            }
        }
    }
}
