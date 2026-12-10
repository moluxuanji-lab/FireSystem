pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Dialogs
import QtQuick.Layouts
import "../components"

WorkbenchPage {
    id: page
    objectName:"projectReviewPage"
    property var service
    readonly property var review:service?.handoffReviewState || ({})
    readonly property var sources:review.sources || []
    readonly property var sections:review.groups || []
    readonly property int pageSize:12
    property int pageNumber:0
    property int chosenSide:0
    property bool hadResult:false
    property Item replayRevealTarget:null
    property bool hadReplay:false
    property string lastResult:""
    readonly property bool stale:sources.some(s=>s.status==="stale")
    readonly property var groupIds:["all","project","network","buses","routing","flow","scenario"]
    readonly property var groupNames:({all:"全部差异",project:"工程身份",network:"以太网",buses:"CAN / RS-485",
        routing:"接收映射",flow:"流程图",scenario:"验收工况"})
    readonly property var areaNames:({project:"工程",ethernet:"以太网",can:"CAN",allow:"CAN 接收白名单",rs485:"RS-485",
        rxMap:"帧解码映射",flow:"扫描及流程定义",inputs:"输入",outputs:"输出",flags:"标志",nodes:"条件",actions:"动作",
        cases:"工况",samples:"时序样本",expectations:"预期"})
    readonly property var keyNames:({name:"名称",projectId:"工程 ID",format:"格式",version:"格式版本",mode:"模式",
        address:"IP 地址",mask:"子网掩码",gateway:"默认网关",bitrate:"CAN 速率",baud:"波特率",parity:"校验",
        dataBits:"数据位",stopBits:"停止位",source:"来源",id:"标识",input:"逻辑输入",output:"逻辑输出",mappingList:"映射列表",
        extended:"扩展帧",offset:"字节偏移",codec:"编码",scanMs:"扫描周期",physical:"虚拟通道",kind:"类型",
        ttlMs:"读数有效时间",maxPulseMs:"最长脉冲",initial:"初始值",op:"运算/动作",value:"值",ms:"时长",ref:"引用",
        a:"条件 A",b:"条件 B",when:"触发条件",code:"事件代码",text:"日志文字",capture:"记录输入",flag:"标志",
        timeMs:"样本时刻",endMs:"结束时间",subject:"目标",on:"输出应打开",fromMs:"起始时刻",toMs:"终止时刻",
        order:"从前到后的顺序",channel:"通道",logicalInput:"逻辑输入",comparison:"比较方式",thresholdC:"温度阈值",
        alarm:"报警",logEvent:"日志代码"})
    readonly property var kindNames:({added:"新增",removed:"删除",changed:"修改",order:"顺序变化"})
    readonly property var filtered:sections.filter(s=>groupBox.currentIndex<=0||s.id===groupIds[groupBox.currentIndex])
                                            .reduce((rows,s)=>rows.concat(s.rows),[])
    readonly property var visibleRows:filtered.slice(pageSize*pageNumber,pageSize*(pageNumber+1))
    readonly property var classification:stale ? "选中的文件已变更，之前的比较不再有效。"
        : review.error ? review.error : !review.compared ? "" : review.changeCount===0 ? "两份包的离线定义没有差异。" : "找到 "+review.changeCount+" 项差异。"

    function t(k){return service?service.i18n.t(k,service.i18n.revision):k}
    function area(s){
        const i=s.indexOf(" ")
        return i<0 ? t(areaNames[s] || s) : t(areaNames[s.slice(0,i)] || s.slice(0,i))+" · "+s.slice(i+1)
    }
    function choose(index){
        chosenSide=index
        service.clearHandoffReviewFile(index,false)
        picker.open()
    }
    function chooseFile(index,url){
        service.chooseHandoffReviewFile(index,url)
    }
    function compare(){
        lastResult="definitions"
        service.compareHandoffReviewFiles()
        pageNumber=0
        groupBox.currentIndex=0
        revealConclusion.restart()
    }
    Connections {
        target:page.service
        function onHandoffReviewChanged(){
            if (!page.review.compared) page.pageNumber=0
            if(page.stale) {
                if(page.hadReplay && page.lastResult==="replay") replayPane.revealOutcome()
                else if(page.hadResult) revealConclusion.restart()
            }
            page.hadResult=page.review.compared
            page.hadReplay=!!page.review.replay?.caseId
        }
    }
    Timer { id:revealConclusion; interval:80; onTriggered:page.reveal(results) }
    Timer {
        id:revealReplay
        interval:85
        onTriggered:if(page.replayRevealTarget) page.reveal(page.replayRevealTarget)
    }
    FileDialog {
        id:picker
        objectName:"projectReviewDialog"
        title:page.t(page.chosenSide===0?"选择左侧交接包":"选择右侧交接包")
        fileMode:FileDialog.OpenFile
        nameFilters:["FireSystem (*.fshandoff)"]
        onAccepted:page.chooseFile(page.chosenSide,selectedFile)
        onRejected:page.service.clearHandoffReviewFile(page.chosenSide,true)
    }
    PageHeader { service:page.service; parentLabel:page.t("工程配置"); parentPage:"engineering"; pageTitle:page.t("版本比对") }
    GridLayout {
        Layout.fillWidth:true
        columns:2
        columnSpacing:12
        Repeater {
            model:page.sources
            delegate: SectionCard {
                id:sourceCard
                required property int index
                required property var modelData
                readonly property bool verified:modelData.status==="verified"
                property bool expanded:false
                objectName:index===0?"projectReviewLeftSource":"projectReviewRightSource"
                Layout.fillWidth:true; Layout.alignment:Qt.AlignTop
                Layout.preferredWidth:1
                title:page.t(index===0?"左侧 · 基准包":"右侧 · 候选包")
                glyph:"folder"
                Text {
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    font.pixelSize:14; color:WorkbenchStyle.ink; font.weight:Font.DemiBold
                    text:sourceCard.modelData.fileName || page.t("尚未选定文件")
                }
                Text {
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.muted
                    visible:!!sourceCard.modelData.projectId
                    text:(sourceCard.modelData.status==="stale"?page.t("上次检查："):"")
                        +(sourceCard.modelData.projectName || "")+" · "+(sourceCard.modelData.projectId || "")
                        +" · "+sourceCard.modelData.scenarioCount+" "+page.t("个工况")
                }
                Text {
                    Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    color:WorkbenchStyle.muted; visible:!!sourceCard.modelData.sha256
                    text:page.t(!sourceCard.verified?"上次检查 SHA-256（已过期）":"已检查 · 文件 SHA-256")+" "+
                         (sourceCard.modelData.sha256||"").slice(0,16)+"…"
                }
                NoticeBanner {
                    objectName:sourceCard.index===0?"projectReviewLeftState":"projectReviewRightState"
                    Layout.fillWidth:true
                    visible:!sourceCard.verified && sourceCard.modelData.status!=="empty"
                    kind:sourceCard.modelData.status==="cancelled"?"info":"warning"
                    text:sourceCard.modelData.error || page.t("已取消选择，此侧未指定。")
                }
                Flow { Layout.fillWidth:true; spacing:6
                    WorkbenchButton {
                        objectName:sourceCard.index===0?"projectReviewChooseLeft":"projectReviewChooseRight"
                        text:page.t("选择交接包"); primary:!sourceCard.verified
                        onClicked:{sourceCard.expanded=false;page.choose(sourceCard.index)}
                    }
                    WorkbenchButton {
                        objectName:sourceCard.index===0?"projectReviewDetailsLeft":"projectReviewDetailsRight"
                        visible:!!sourceCard.modelData.sourcePath
                        text:page.t(sourceCard.expanded?"收起来源":"来源详情")
                        onClicked:sourceCard.expanded=!sourceCard.expanded
                    }
                }
                Text {
                    objectName:sourceCard.index===0?"projectReviewLeftPath":"projectReviewRightPath"
                    Layout.fillWidth:true; visible:sourceCard.expanded
                    textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.ink
                    text:sourceCard.modelData.sourcePath || ""
                }
                ColumnLayout {
                    Layout.fillWidth:true; spacing:5; visible:sourceCard.expanded && !!sourceCard.modelData.sha256
                    Repeater {
                        model:[
                            [page.t(sourceCard.verified?"文件 SHA-256":"上次检查的文件 SHA-256（已过期）"), sourceCard.modelData.sha256],
                            [page.t("工程摘要"), sourceCard.modelData.scope?.projectSha256],
                            [page.t("流程源摘要"), sourceCard.modelData.scope?.graphSha256],
                            [page.t("工况摘要"), sourceCard.modelData.scope?.scenariosSha256]]
                        delegate:ColumnLayout {
                            id:dig
                            required property var modelData
                            Layout.fillWidth:true
                            Text { Layout.fillWidth:true; color:WorkbenchStyle.muted; text:dig.modelData[0] || "" }
                            Text { Layout.fillWidth:true; color:WorkbenchStyle.ink; wrapMode:Text.WrapAnywhere
                                textFormat:Text.PlainText; text:dig.modelData[1] || "" }
                        }
                    }
                }
            }
        }
    }
    WorkbenchButton {
        objectName:"projectReviewCompare"; primary:true
        text:page.t("比较已选版本"); disabled:!page.review.canCompare
        onClicked:page.compare()
    }
    HandoffReplayPane {
        id:replayPane
        Layout.fillWidth:true
        service:page.service
        review:page.review
        stale:page.stale
        onReceiptRequested:{
            page.replayRevealTarget=receiptPane
            revealReplay.restart()
        }
        onRevealRequested:item=>{
            if(!page.stale) page.lastResult="replay"
            page.replayRevealTarget=item
            revealReplay.restart()
        }
    }
    ReplayReceiptPane {
        id:receiptPane
        Layout.fillWidth:true
        service:page.service; review:page.review
        onRevealRequested:item=>{
            page.replayRevealTarget=item
            revealReplay.restart()
        }
    }
    SectionCard {
        id:results
        objectName:"projectReviewResult"
        Layout.fillWidth:true; title:page.t("对照结果"); glyph:"check"
        Text {
            Layout.fillWidth:true; textFormat:Text.PlainText; wrapMode:Text.Wrap
            color:WorkbenchStyle.muted
            text:page.t("只比较文件中保存的定义，不载入、不写入，不代表运行等效、已验收或可部署。")
        }
        NoticeBanner {
            objectName:"projectReviewOutcome"; Layout.fillWidth:true
            text:page.classification || page.t("请各选一份交接包，检查通过后再比较。")
            kind:(page.stale||page.review.error)?"warning":"info"
        }
        Text {
            objectName:"projectReviewIdentityResult"
            Layout.fillWidth:true; visible:!!page.review.compared
            textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.ink
            text:page.review.compared
                ? (page.review.sameId ? page.t("项目 ID 相同，按两份独立快照对照")
                    : page.t("项目 ID 不同，仅并排对照，不合并"))
                    +": "+(page.sources[0].projectId||"")+" → "+(page.sources[1].projectId||"")
                : ""
        }
        Text {
            objectName:"projectReviewSourcePair"
            Layout.fillWidth:true; visible:!!page.review.compared
            textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.muted
            text:page.review.compared ? (page.t("基准")+" "+page.sources[0].fileName+" · "+page.sources[0].sha256.slice(0,12)
                        +" → "+page.t("候选")+" "+page.sources[1].fileName+" · "+page.sources[1].sha256.slice(0,12)) : ""
        }
        Text {
            objectName:"projectReviewSameBytes"; Layout.fillWidth:true
            visible:!!page.review.compared && page.sources[0].sha256===page.sources[1].sha256
            textFormat:Text.PlainText; color:WorkbenchStyle.muted; wrapMode:Text.WrapAnywhere
            text:!page.review.compared ? "" : page.t(page.sources[0].sourcePath===page.sources[1].sourcePath
                  ?"两侧选的是同一个文件。":"两份文件的字节完全相同。")
        }
        RowLayout { Layout.fillWidth:true; visible:!!page.review.compared && page.review.changeCount>0
            Text { color:WorkbenchStyle.muted; text:page.t("查看") }
            WorkbenchComboBox {
                id:groupBox; objectName:"projectReviewGroup"
                model:page.groupIds.map(k=>{
                    const section=page.sections.find(s=>s.id===k)
                    return page.t(page.groupNames[k])+" ("+(k==="all"?(page.review.changeCount||0):(section?.rows.length||0))+")"
                })
                Layout.fillWidth:true; Layout.maximumWidth:280
                onActivated:{page.pageNumber=0}
                Accessible.name:page.t("查看差异分组")
            }
        }
        Text {
            Layout.fillWidth:true; visible:!!page.review.compared && page.review.changeCount>0
            color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            text:page.t("顺序变化记录相同条目的前后排列，不推断影响；改标识显示为删除与新增。")
        }
        Text {
            objectName:"projectReviewEmptyGroup"; Layout.fillWidth:true; visible:!!page.review.compared && page.review.changeCount>0 && page.filtered.length===0
            text:page.t("此分组定义没有差异。"); color:WorkbenchStyle.ink
        }
    }
    Repeater {
        model:page.visibleRows
        delegate: SectionCard {
            id:entry
            required property var modelData
            property bool details:false
            Layout.fillWidth:true
            title:page.t(page.kindNames[modelData.kind])+" · "+page.area(modelData.area)
            glyph:modelData.kind==="order"?"list":"edit"
            Text {
                objectName:"projectReviewRowName"; Layout.fillWidth:true
                visible:!!entry.modelData.item
                textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                color:WorkbenchStyle.ink; text:entry.modelData.item || ""
            }
            Text {
                Layout.fillWidth:true; visible:entry.modelData.leftIndex>=0 || entry.modelData.rightIndex>=0
                textFormat:Text.PlainText; color:WorkbenchStyle.muted
                text:page.t("列表位置")+"  "+(entry.modelData.leftIndex<0?"—":entry.modelData.leftIndex+1)
                    +" → "+(entry.modelData.rightIndex<0?"—":entry.modelData.rightIndex+1)
            }
            GridLayout {
                Layout.fillWidth:true; columns:3; columnSpacing:10
                Text { text:page.t("字段"); color:WorkbenchStyle.muted; Layout.preferredWidth:115 }
                Text { text:page.t("基准包"); color:WorkbenchStyle.muted; Layout.fillWidth:true; Layout.preferredWidth:190 }
                Text { text:page.t("候选包"); color:WorkbenchStyle.muted; Layout.fillWidth:true; Layout.preferredWidth:190 }
                Repeater {
                    model:entry.details?entry.modelData.fields:entry.modelData.fields.slice(0,3)
                    // One flat grid row per field, no JSON or styled user content.
                    delegate:RowLayout {
                        id:value
                        required property var modelData
                        Layout.columnSpan:3; Layout.fillWidth:true; spacing:10
                        Text { text:page.t(page.keyNames[value.modelData.key]||value.modelData.key)
                            color:WorkbenchStyle.ink; Layout.preferredWidth:115; wrapMode:Text.WrapAnywhere }
                        Text {
                            objectName:"projectReviewLeftValue"; Layout.fillWidth:true; Layout.preferredWidth:190
                            textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                            color:value.modelData.leftPresent?WorkbenchStyle.ink:WorkbenchStyle.muted; text:value.modelData.left
                        }
                        Text {
                            objectName:"projectReviewRightValue"; Layout.fillWidth:true; Layout.preferredWidth:190
                            textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                            color:value.modelData.rightPresent?WorkbenchStyle.ink:WorkbenchStyle.muted; text:value.modelData.right
                        }
                    }
                }
            }
            WorkbenchButton {
                objectName:"projectReviewExpandRow"; visible:entry.modelData.fields.length>3
                text:entry.details?page.t("收起字段"):page.t("显示全部字段")+" ("+entry.modelData.fields.length+")"
                onClicked:entry.details=!entry.details
            }
        }
    }
    RowLayout {
        Layout.fillWidth:true; visible:page.filtered.length>page.pageSize
        WorkbenchButton { objectName:"projectReviewPagePrev"; disabled:page.pageNumber<=0
            text:page.t("上一页"); onClicked:{--page.pageNumber;revealConclusion.restart()} }
        Text { Layout.fillWidth:true; horizontalAlignment:Text.AlignHCenter; color:WorkbenchStyle.ink
            text:(page.pageNumber+1)+" / "+Math.ceil(page.filtered.length/page.pageSize) }
        WorkbenchButton { objectName:"projectReviewPageNext"; disabled:(page.pageNumber+1)*page.pageSize>=page.filtered.length
            text:page.t("下一页"); onClicked:{++page.pageNumber;revealConclusion.restart()} }
    }
}
