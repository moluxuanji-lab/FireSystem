pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import FluentUI
import "../components"

WorkbenchPage {
    id: page
    objectName: "graphDesignerPage"
    property var service
    property var graph: blank()
    property var frames: []
    property var result: null
    property int selected: -1
    property string notice: ""
    property bool invalid: false
    readonly property var groups: ["inputs","outputs","flags","nodes","actions"]
    readonly property string group: groups[category.currentIndex] || "inputs"
    readonly property var choices: ({ inputs:["analog","digital"], outputs:["pulse-limit"],flags:["false","true"],
        nodes:["ge","eq","valid","flag","output","outputAge","and","or","not","held"], actions:["alarm","log","pulse","stop","set","clear"]})
    function t(k) { return service ? service.i18n.t(k,service.i18n.revision) : k }
    function blank() {return {format:"firesystem.scan-graph",version:1,scanMs:100,inputs:[],outputs:[],flags:[],nodes:[],actions:[]} }
    function copy(o) { return JSON.parse(JSON.stringify(o)) }
    function options(g) {return (graph[g] || []).map(x=>x.id)}
    function refsOne(g,op) {
        if(g==="actions") return options("nodes")
        if(g!=="nodes") return []
        if(["ge","eq","valid"].indexOf(op)>=0)return options("inputs")
        if(op==="flag")return options("flags")
        if(op==="output"||op==="outputAge")return options("outputs")
        return options("nodes")
    }
    function refsTwo(g,op) {
        if(g==="nodes" && (op==="and"||op==="or"))return options("nodes")
        if(g==="actions" && (op==="pulse"||op==="stop"))return options("outputs")
        if(g==="actions" && (op==="set"||op==="clear"))return options("flags")
        return []
    }
    function select(g,i) {
        category.currentIndex=groups.indexOf(g)
        selected=i
        const row=graph[g][i]
        if(!row)return
        rowId.text=row.id
        let mode=row.op || row.kind || (g==="flags" ? String(row.initial) : "pulse-limit")
        opBox.currentIndex=Math.max(0,choices[g].indexOf(mode))
        physical.text=row.physical || ""
        const r1=row.when || row.input || row.a || row.ref || "", r2=row.b || row.output || row.flag || ""
        arg1.currentIndex=arg1.model.indexOf(r1)
        arg2.currentIndex=arg2.model.indexOf(r2)
        const number=row.ttlMs ?? row.maxPulseMs ?? row.value ?? row.ms ?? 0
        argNumber.value=number; annotation.text=row.code || ""
    }
    function row() {
        const g=group,op=opBox.currentText,id=rowId.text.trim(),v=argNumber.value
        const x=arg1.currentText,y=arg2.currentText
        if(g==="inputs")return {id:id,physical:physical.text.trim(),kind:op,ttlMs:v}
        if(g==="outputs")return {id:id,physical:physical.text.trim(),maxPulseMs:v}
        if(g==="flags")return {id:id,initial:op==="true"}
        let r={id:id,op:op}
        if(g==="nodes") {
            if(op==="ge"||op==="eq"){r.input=x;r.value=v}
            else if(op==="valid")r.input=x
            else if(op==="flag"||op==="output"||op==="outputAge"){r.ref=x;if(op==="outputAge")r.ms=v}
            else if(op==="and"||op==="or"){r.a=x;r.b=y}
            else {r.a=x;if(op==="held")r.ms=v}
        } else {
            r.when=x
            if(op==="alarm"||op==="log")r.code=annotation.text.trim()
            if(op==="pulse"){r.output=y;r.ms=v}
            if(op==="stop")r.output=y
            if(op==="set"||op==="clear")r.flag=y
        }
        return r
    }
    function put(what) {
        const n=copy(graph), rows=n[group], idx=selected
        if(what!=="remove"){
            const r=row()
            if(!r.id||rows.some((v,i)=>v.id===r.id&&(what==="add"||i!==idx))){invalid=true;notice=t("标识为空或重复");return}
            if(what==="add"){rows.push(r);selected=rows.length-1}
            else if(idx>=0 && idx<rows.length)rows[idx]=r
            else return
        }else {if(idx<0||idx>=rows.length)return;rows.splice(idx,1);selected=-1}
        graph=n;result=null;invalid=false;notice=""
    }
    function applyGraph() {
        const r=service.graphValidation(graph)
        if(!r.ok){invalid=true;notice=t("流程图无效")+" · "+(r.location || r.error);return false}
        const p=copy(service.activeOfflineProject);p.workflow=copy(graph)
        const a=service.activateOfflineProject(p)
        invalid=!a.ok;notice=a.ok?t("已应用到离线工程"):a.error;return a.ok
    }
    function clearGraph() {graph=blank();frames=[];result=null;selected=-1;notice="";invalid=false}
    function replay() {
        result=service.simulateGraph(graph,frames,until.value)
        invalid=!result.ok;notice=result.ok?t("离线回放完成"):(result.error+" · "+(result.location||""))
    }
    function restore() {
        const w=service ? service.activeOfflineProject.workflow : null
        if(w && w.format==="firesystem.scan-graph")graph=copy(w)
        else graph=blank()
        scan.value=graph.scanMs
    }
    Component.onCompleted: restore()
    PageHeader {service:page.service;parentLabel:page.t("工程配置");parentPage:"engineering";pageTitle:page.t("可编程流程图")}
    SectionCard {
        Layout.fillWidth:true;title:page.t("项目流程");glyph:"flow"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.t("先映射输入输出，再连接条件和动作。此工作台不连接物理设备。")}
        RowLayout {
            Layout.fillWidth:true
            Text {text:page.t("扫描间隔（ms）");color:WorkbenchStyle.ink}
            FluSpinBox {id:scan;objectName:"graphScan";from:1;to:1000;value:100;editable:true
                onValueModified:{let n=page.copy(page.graph);n.scanMs=value;page.graph=n;page.result=null}}
            Item {Layout.fillWidth:true}
            WorkbenchButton {text:page.t("清空草图");objectName:"graphBlank";onClicked:{page.clearGraph();scan.value=100}}
            WorkbenchButton {text:page.t("应用到离线工程");objectName:"graphApply";primary:true;onClicked:page.applyGraph()}
        }
        Text {Layout.fillWidth:true;text:page.notice;visible:text!=="";wrapMode:Text.Wrap;color:page.invalid?WorkbenchStyle.danger:WorkbenchStyle.ink}
    }
    SectionCard {
        Layout.fillWidth:true;title:page.t("图形连接");glyph:"flow"
        Text {visible:!diagram.items.length;color:WorkbenchStyle.muted;text:page.t("添加条件节点和动作后，这里显示它们的连线。")}
        Flickable {
            id:diagram; objectName:"graphCanvas"; Layout.fillWidth:true;Layout.preferredHeight:Math.min(290,Math.max(64,contentHeight))
            clip:true;boundsBehavior:Flickable.StopAtBounds
            property var items:page.graph.nodes.map(n=>Object.assign({group:"nodes"},n)).concat(page.graph.actions.map(a=>Object.assign({group:"actions"},a)))
            readonly property int columns: Math.max(1,Math.floor((width-20)/164))
            contentWidth:width;contentHeight:Math.ceil(items.length/columns)*70
            function xpos(i){return 8+(i%columns)*164}
            function ypos(i){return 6+Math.floor(i/columns)*70}
            function origin(ref){return page.graph.nodes.findIndex(n=>n.id===ref)}
            ScrollBar.vertical: ScrollBar {}
            Canvas {
                id:edges;width:diagram.contentWidth;height:diagram.contentHeight
                Connections {target:diagram;function onItemsChanged(){edges.requestPaint()} function onColumnsChanged(){edges.requestPaint()}}
                onPaint:{const c=getContext("2d");c.clearRect(0,0,width,height);c.strokeStyle=WorkbenchStyle.accent;c.lineWidth=1.5
                    for(let i=0;i<diagram.items.length;i++){const n=diagram.items[i];const refs=n.group==="actions"?[n.when]:[n.a,n.b];
                        for(let ref of refs){const j=diagram.origin(ref);if(j<0)continue
                            const x1=diagram.xpos(j)+72,y1=diagram.ypos(j)+43,x2=diagram.xpos(i)+72,y2=diagram.ypos(i)
                            c.beginPath();c.moveTo(x1,y1);c.lineTo(x1,y1+8);c.lineTo(x2,y1+8);c.lineTo(x2,y2);c.stroke()}}}
            }
            Repeater {
                model:diagram.items
                Rectangle {
                    id:graphCard;required property int index;required property var modelData
                    x:diagram.xpos(index);y:diagram.ypos(index);width:144;height:43;radius:5
                    border.color:modelData.group===page.group && (modelData.group==="nodes"?index:index-page.graph.nodes.length)===page.selected?WorkbenchStyle.accent:WorkbenchStyle.line
                    color:modelData.group==="actions"?WorkbenchStyle.tint:WorkbenchStyle.panel
                    Column {anchors.left:parent.left;anchors.leftMargin:8;anchors.verticalCenter:parent.verticalCenter;width:parent.width-16
                        Text {width:parent.width;text:graphCard.modelData.id;elide:Text.ElideRight;color:WorkbenchStyle.ink;font.bold:true}
                        Text {width:parent.width;text:graphCard.modelData.op+"  "+(graphCard.modelData.when||graphCard.modelData.input||graphCard.modelData.a||graphCard.modelData.ref||"");elide:Text.ElideRight;color:WorkbenchStyle.muted}}
                    MouseArea {anchors.fill:parent;onClicked:page.select(graphCard.modelData.group,graphCard.modelData.group==="nodes"?graphCard.index:graphCard.index-page.graph.nodes.length)}
                }
            }
        }
    }
    SectionCard {
        Layout.fillWidth:true;title:page.t("映射与节点");glyph:"sliders"
        GridLayout {
            Layout.fillWidth:true;columns:2;columnSpacing:12;rowSpacing:8
            Text {color:WorkbenchStyle.ink;text:page.t("类别")}
            WorkbenchComboBox {id:category;objectName:"graphCategory";model:page.groups;Layout.fillWidth:true;onCurrentIndexChanged:page.selected=-1}
            Text {color:WorkbenchStyle.ink;text:page.t("现有条目")}
            WorkbenchComboBox {id:pick;objectName:"graphExisting";model:page.options(page.group);Layout.fillWidth:true;currentIndex:page.selected;onActivated:i=>page.select(page.group,i)}
            Text {color:WorkbenchStyle.ink;text:page.t("标识")}
            FluTextBox {id:rowId;objectName:"graphId";maximumLength:40;Layout.fillWidth:true;placeholderText:"id"}
            Text {color:WorkbenchStyle.ink;text:page.t("类型")}
            WorkbenchComboBox {id:opBox;objectName:"graphOperation";Layout.fillWidth:true;model:page.choices[page.group]||[]}
            Text {visible:physical.visible;color:WorkbenchStyle.ink;text:page.t("物理通道")}
            FluTextBox {id:physical;objectName:"graphPhysical";visible:page.group==="inputs"||page.group==="outputs";Layout.fillWidth:true;maximumLength:40;placeholderText:"AI3 / DI2 / DO7"}
            Text {visible:arg1.visible;color:WorkbenchStyle.ink;text:page.group==="actions"?page.t("触发条件"):page.t("输入或依赖")}
            WorkbenchComboBox {id:arg1;objectName:"graphArg1";visible:["nodes","actions"].indexOf(page.group)>=0;Layout.fillWidth:true;model:page.refsOne(page.group,opBox.currentText)}
            Text {visible:arg2.visible;color:WorkbenchStyle.ink;text:page.t("目标或第二依赖")}
            WorkbenchComboBox {id:arg2;objectName:"graphArg2";visible:model.length>0 || ["and","or","set","clear","pulse","stop"].indexOf(opBox.currentText)>=0;Layout.fillWidth:true;model:page.refsTwo(page.group,opBox.currentText)}
            Text {visible:argNumber.visible;color:WorkbenchStyle.ink;text:page.group==="inputs"?page.t("样本有效期（ms）"):page.group==="outputs"?page.t("输出限时（ms）"):page.t("阈值或时长（ms）")}
            FluSpinBox {id:argNumber;objectName:"graphNumber";visible:["inputs","outputs"].indexOf(page.group)>=0||["ge","eq","held","pulse","outputAge"].indexOf(opBox.currentText)>=0
                Layout.fillWidth:true;from:-1000000;to:86400000;value:1000;editable:true}
            Text {visible:annotation.visible;color:WorkbenchStyle.ink;text:page.t("事件代码")}
            FluTextBox {id:annotation;objectName:"graphAnnotation";visible:page.group==="actions"&&["log","alarm"].indexOf(opBox.currentText)>=0;Layout.fillWidth:true;maximumLength:40;placeholderText:"USER.ALARM_CONTEXT"}
        }
        RowLayout {
            WorkbenchButton {text:page.t("添加");objectName:"graphAdd";onClicked:page.put("add")}
            WorkbenchButton {text:page.t("更新选中项");objectName:"graphUpdate";disabled:page.selected<0;onClicked:page.put("update")}
            WorkbenchButton {text:page.t("删除选中项");objectName:"graphRemove";disabled:page.selected<0;onClicked:page.put("remove")}
        }
    }
    SectionCard {
        Layout.fillWidth:true;title:page.t("离线回放");glyph:"pulse"
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;text:page.t("按时间添加物理通道样本。仿真不会控制设备。")}
        GridLayout {
            Layout.fillWidth:true;columns:2
            Text {color:WorkbenchStyle.ink;text:page.t("物理通道")}
            WorkbenchComboBox {id:channel;objectName:"graphTracePin";model:page.graph.inputs.map(i=>i.physical);Layout.fillWidth:true}
            Text {color:WorkbenchStyle.ink;text:page.t("样本时刻（ms）")}
            FluSpinBox {id:at;objectName:"graphTraceTime";editable:true;from:0;to:10000000;stepSize:scan.value}
            Text {color:WorkbenchStyle.ink;text:page.t("样本值")}
            RowLayout {FluSpinBox {id:sample;objectName:"graphTraceValue";editable:true;from:-1000000;to:1000000} CheckBox {id:unknown;text:page.t("无效")}}
            Text {color:WorkbenchStyle.ink;text:page.t("结束时刻（ms）")}
            FluSpinBox {id:until;objectName:"graphEnd";editable:true;from:0;to:10000000;value:1000;stepSize:scan.value}
        }
        RowLayout {
            WorkbenchButton {text:page.t("加入样本");objectName:"graphAppend";onClicked:page.frames=page.frames.concat([{timeMs:at.value,physical:channel.currentText,value:unknown.checked?null:sample.value}])}
            WorkbenchButton {text:page.t("清空样本");onClicked:{page.frames=[];page.result=null}}
            WorkbenchButton {text:page.t("回放");objectName:"graphReplay";primary:true;onClicked:page.replay()}
        }
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;text:page.t("样本数")+" · "+page.frames.length}
        Text {Layout.fillWidth:true;visible:!!page.result;text:page.result?(page.result.ok?page.t("仿真通过"):page.t("仿真失败（部分记录）")):"";color:page.result&&page.result.ok?WorkbenchStyle.ink:WorkbenchStyle.danger}
        Text {Layout.fillWidth:true;visible:page.result&&page.result.journal&&page.result.journal.omittedRecords>0
            text:visible?page.t("显示记录已达上限，未显示")+" · "+page.result.journal.omittedRecords:"";color:WorkbenchStyle.muted}
        Repeater {model:page.result && page.result.journal?page.result.journal.records.slice(-32):[]
            Text {required property var modelData;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.ink
                text:modelData.timeMs+" ms    "+modelData.event+"    "+modelData.detail;textFormat:Text.PlainText}}
    }
}
