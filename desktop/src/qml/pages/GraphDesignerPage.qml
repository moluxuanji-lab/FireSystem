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
    property int owningEpoch:-1
    property var undoDraft:null
    property var frames: []
    property string rowBase: ""
    readonly property bool rowPending: rowBase!=="" && JSON.stringify(editorValues())!==rowBase
    function editorValues() {
        return [rowId.text,physical.text,opBox.currentIndex,arg1.currentIndex,arg2.currentIndex,
                argNumber.value,annotation.text,logNote.text,logCapture.currentIndex]
    }
    function resetRowBase() { rowBase=JSON.stringify(editorValues()) }
    function setEditor(v) {
        rowId.text=v[0]; physical.text=v[1]; opBox.currentIndex=v[2]
        arg1.currentIndex=v[3];arg2.currentIndex=v[4];argNumber.value=v[5]
        annotation.text=v[6];logNote.text=v[7];logCapture.currentIndex=v[8]
    }
    function discardRow() {
        if (rowBase!=="") setEditor(JSON.parse(rowBase))
        invalid=false;notice=""
    }
    function staleResult(){if(result){result=null;invalid=false;notice=t("输入已修改，请重新回放")}}
    onFramesChanged:staleResult()
    Component.onDestruction:if(service&&owningEpoch>=0)service.keepUiDraft("graph",owningEpoch,
        {graph:graph,frames:frames,endMs:until.value,rowPending:rowPending,
         editor:rowPending?{group:category.currentIndex,selected:selected,baseline:rowBase,values:editorValues()}:null})
    property var result: null
    property int selected: -1
    property string notice: ""
    property bool invalid: false
    readonly property var groups: ["inputs","outputs","flags","nodes","actions"]
    readonly property string group: groups[category.currentIndex] || "inputs"
    readonly property var choices: ({ inputs:["analog","digital"], outputs:["pulse-limit"],flags:["false","true"],
        nodes:["ge","eq","valid","flag","output","outputAge","and","or","not","held"], actions:["alarm","log","pulse","stop","set","clear"]})
    function t(k) { return service ? service.i18n.t(k,service.i18n.revision) : k }
    function canonical(v) {
        if(Array.isArray(v))return v.map(canonical)
        if(v!==null && typeof v==="object"){let x={};for(const k of Object.keys(v).sort())x[k]=canonical(v[k]);return x}
        return v
    }
    readonly property var activeWorkflow:service ? service.canonicalWorkflow(service.activeOfflineProject.workflow||{}) : null
    readonly property bool graphDirty:!activeWorkflow || JSON.stringify(canonical(graph))!==JSON.stringify(canonical(activeWorkflow))
    readonly property var captions:({ge:"大于或等于",eq:"等于",valid:"有效输入",flag:"标志状态",output:"输出状态",outputAge:"输出已持续",and:"并且",or:"或者",not:"取反",held:"连续成立",alarm:"报警",log:"自定义日志",pulse:"限时输出",stop:"收回输出",set:"设置标志",clear:"清除标志"})
    function formula(n){
        if(!n)return ""
        const op=n.op
        if(op==="and"||op==="or")return n.a+(op==="and"?" 且 ":" 或 ")+n.b
        if(op==="ge"||op==="eq")return n.input+(op==="ge"?" ≥ ":" = ")+n.value
        if(op==="held"||op==="outputAge")return (n.a||n.ref)+" 持续 "+n.ms+" ms"
        if(op==="valid")return n.input+" 有效"
        if(op==="not")return "非 "+n.a
        if(op==="flag"||op==="output")return captions[op]+"："+n.ref
        return n.when+" → "+(captions[op]||op)+"："+(n.code||n.output||n.flag||"")+(n.ms!==undefined?" ("+n.ms+" ms)":"")
    }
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
        argNumber.value=number; annotation.text=row.code || "";logNote.text=row.text||"";logCapture.currentIndex=Math.max(0,logCapture.model.indexOf(row.capture||""))
        resetRowBase()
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
            if(op==="log"){if(logNote.text)r.text=logNote.text;if(logCapture.currentIndex>0)r.capture=logCapture.currentText;}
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
        resetRowBase()
    }
    function applyGraph() {
        if(rowPending){ invalid=true; notice=t("请先添加、更新或放弃正在编辑的行"); return false }
        const r=service.graphValidation(graph)
        if(!r.ok){invalid=true;notice=t("流程图无效")+" · "+(r.location || r.error);return false}
        const a=service.applyProjectDomain("graph",graph)
        if(a.ok)owningEpoch=service.draftEpoch;invalid=!a.ok;notice=a.ok?t("已应用到离线工程"):a.error;return a.ok
    }
    function clearGraph() {undoDraft={graph:copy(graph),frames:copy(frames)};graph=blank();frames=[];result=null;selected=-1;notice="";invalid=false;resetRowBase()}
    function replay() {
        result=service.simulateGraph(graph,frames,until.value)
        invalid=!result.ok;notice=result.ok?t("离线回放完成"):(result.error+" · "+(result.location||""))
    }
    function restore() {
        const w=activeWorkflow
        if(w && w.format==="firesystem.scan-graph")graph=copy(w)
        else graph=blank()
        owningEpoch=service?service.draftEpoch:-1
        const draft=service?service.uiDraft("graph"):({})
        if(draft.graph){graph=copy(draft.graph);frames=copy(draft.frames);until.value=draft.endMs}
        scan.value=graph.scanMs
        resetRowBase()
        if(draft.editor && draft.rowPending){
            category.currentIndex=draft.editor.group;selected=draft.editor.selected
            setEditor(draft.editor.values);rowBase=draft.editor.baseline
        }
    }
    Component.onCompleted: restore()
    PageHeader {service:page.service;parentLabel:page.t("工程配置");parentPage:"engineering";pageTitle:page.t("可编程流程图")}
    SectionCard {
        Layout.fillWidth:true;title:page.t("项目流程");glyph:"flow"
        Text {Layout.fillWidth:true;color:WorkbenchStyle.ink;wrapMode:Text.Wrap;text:page.t("当前工程")+"："+(page.service?page.service.activeOfflineProject.name:"—")+"  ·  "+(page.graphDirty?page.t("图为未应用草稿"):page.t("图已应用到当前工程"))}
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.t("先映射输入输出，再连接条件和动作。此工作台不连接物理设备。")}
        RowLayout {
            Layout.fillWidth:true
            Text {text:page.t("扫描间隔（ms）");color:WorkbenchStyle.ink}
            FluSpinBox {id:scan;objectName:"graphScan";from:1;to:1000;value:100;editable:true
                onValueModified:{let n=page.copy(page.graph);n.scanMs=value;page.graph=n;page.result=null}}
            Item {Layout.fillWidth:true}
            WorkbenchButton {text:page.t("清空草图");objectName:"graphBlank";onClicked:{page.clearGraph();scan.value=100}}
            WorkbenchButton {text:page.t("撤销清空");visible:!!page.undoDraft;onClicked:{page.graph=page.undoDraft.graph;page.frames=page.undoDraft.frames;scan.value=page.graph.scanMs;page.undoDraft=null}}
            WorkbenchButton {text:page.t("应用到离线工程");objectName:"graphApply";primary:true;onClicked:page.applyGraph()}
        }
        Text {Layout.fillWidth:true;text:page.notice;visible:text!=="";wrapMode:Text.Wrap;color:page.invalid?WorkbenchStyle.danger:WorkbenchStyle.ink}
    }
    SectionCard {
        Layout.fillWidth:true;title:page.t("图形连接");glyph:"flow"
        Text {visible:!diagram.items.length;color:WorkbenchStyle.muted;text:page.t("添加条件节点和动作后，这里显示它们的连线。")}
        Text {Layout.fillWidth:true;color:WorkbenchStyle.ink;wrapMode:Text.Wrap;textFormat:Text.PlainText
            text:!diagram.items[diagram.selectedIndex]?page.t("选择节点，仅显示它的直接连线。Tab 选择，左右键切换。"):
                diagram.items[diagram.selectedIndex].id+"  ·  "+page.formula(diagram.items[diagram.selectedIndex])}
        Flickable {
            id:diagram; objectName:"graphCanvas"; Layout.fillWidth:true;Layout.preferredHeight:Math.min(290,Math.max(64,contentHeight))
            clip:true;boundsBehavior:Flickable.StopAtBounds
            property var items:page.graph.nodes.map(n=>Object.assign({group:"nodes"},n)).concat(page.graph.actions.map(a=>Object.assign({group:"actions"},a)))
            readonly property int columns: Math.max(1,Math.floor((width-20)/164))
            contentWidth:width;contentHeight:Math.ceil(items.length/columns)*70
            function xpos(i){return 8+(i%columns)*164}
            function ypos(i){return 6+Math.floor(i/columns)*70}
            readonly property int selectedIndex:page.selected<0?-1:page.group==="nodes"?page.selected:page.group==="actions"?page.graph.nodes.length+page.selected:-1
            function refs(i){if(i<0||i>=items.length)return [];const n=items[i];return n.group==="actions"?[n.when]:[n.a,n.b].filter(x=>!!x)}
            function related(i){if(selectedIndex<0||selectedIndex>=items.length||i===selectedIndex)return true;return refs(i).includes(items[selectedIndex].id)||refs(selectedIndex).includes(items[i].id)}
            function choose(i){if(i<0||i>=items.length)return;const row=items[i];page.select(row.group,row.group==="nodes"?i:i-page.graph.nodes.length)
                diagram.forceActiveFocus()
                if(ypos(i)<contentY)contentY=ypos(i);if(ypos(i)+44>contentY+height)contentY=Math.min(contentHeight-height,ypos(i)+44-height)}
            function origin(ref){return page.graph.nodes.findIndex(n=>n.id===ref)}
            activeFocusOnTab:true
            Keys.onPressed:e=>{let delta=0;if(e.key===Qt.Key_Left)delta=-1;else if(e.key===Qt.Key_Right)delta=1
                else if(e.key===Qt.Key_Up)delta=-columns;else if(e.key===Qt.Key_Down)delta=columns;else return
                if(items.length)choose(Math.max(0,Math.min((selectedIndex<0?0:selectedIndex)+delta,items.length-1)));e.accepted=true}
            onActiveFocusChanged:if(activeFocus&&selectedIndex<0&&items.length)choose(0)
            ScrollBar.vertical: ScrollBar {}
            Canvas {
                id:edges;width:diagram.contentWidth;height:diagram.contentHeight
                Connections {target:diagram;function onItemsChanged(){edges.requestPaint()} function onColumnsChanged(){edges.requestPaint()} function onSelectedIndexChanged(){edges.requestPaint()}}
                onPaint:{const c=getContext("2d");c.clearRect(0,0,width,height);const focus=diagram.selectedIndex
                    if(focus<0||focus>=diagram.items.length)return
                    for(let i=0;i<diagram.items.length;i++)for(const ref of diagram.refs(i)){
                        const j=diagram.origin(ref);if(j<0||(i!==focus&&j!==focus))continue
                        const x1=diagram.xpos(j)+72,y1=diagram.ypos(j)+43,x2=diagram.xpos(i)+72,y2=diagram.ypos(i)
                        c.strokeStyle=i===focus?WorkbenchStyle.accent:WorkbenchStyle.muted;c.fillStyle=c.strokeStyle;c.lineWidth=2
                        c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo(x1,y1+25,x2,y2-24,x2,y2-4);c.stroke()
                        c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-4,y2-7);c.lineTo(x2+4,y2-7);c.closePath();c.fill()
                    }}
            }
            Repeater {
                id:cards; model:diagram.items
                Rectangle {
                    id:graphCard;required property int index;required property var modelData
                    x:diagram.xpos(index);y:diagram.ypos(index);width:144;height:43;radius:5
                    border.width:diagram.selectedIndex===index?2:1
                    border.color:diagram.selectedIndex===index?WorkbenchStyle.accent:WorkbenchStyle.line
                    color:modelData.group==="actions"?WorkbenchStyle.tint:WorkbenchStyle.panel
                    Column {anchors.left:parent.left;anchors.leftMargin:8;anchors.verticalCenter:parent.verticalCenter;width:parent.width-16
                        Text {width:parent.width;text:graphCard.modelData.id;elide:Text.ElideRight;color:WorkbenchStyle.ink;font.bold:true}
                        Text {width:parent.width;text:page.formula(graphCard.modelData);elide:Text.ElideRight;color:WorkbenchStyle.muted}}
                    MouseArea {anchors.fill:parent;onClicked:diagram.choose(graphCard.index)}
                }
            }
        }
    }
    SectionCard {
        Layout.fillWidth:true;title:page.t("映射与节点");glyph:"sliders"
        GridLayout {
            Layout.fillWidth:true;columns:2;columnSpacing:12;rowSpacing:8
            Text {color:WorkbenchStyle.ink;text:page.t("类别")}
            WorkbenchComboBox {id:category;objectName:"graphCategory";model:page.groups;Layout.fillWidth:true;onCurrentIndexChanged:page.selected=-1
                enabled:!page.rowPending; onActivated:page.resetRowBase()}
            Text {color:WorkbenchStyle.ink;text:page.t("现有条目")}
            WorkbenchComboBox {id:pick;objectName:"graphExisting";model:page.options(page.group);Layout.fillWidth:true;currentIndex:page.selected
                enabled:!page.rowPending;onActivated:i=>page.select(page.group,i)}
            Text {color:WorkbenchStyle.ink;text:page.t("标识")}
            FluTextBox {id:rowId;objectName:"graphId";maximumLength:40;Layout.fillWidth:true;placeholderText:"id"}
            Text {color:WorkbenchStyle.ink;text:page.t("类型")}
            WorkbenchComboBox {id:opBox;objectName:"graphOperation";displayText:page.captions[currentText]||currentText;Layout.fillWidth:true;model:page.choices[page.group]||[]}
            Text {visible:physical.visible;color:WorkbenchStyle.ink;text:page.t("物理通道")}
            FluTextBox {id:physical;objectName:"graphPhysical";visible:page.group==="inputs"||page.group==="outputs";Layout.fillWidth:true;maximumLength:40;placeholderText:"AI3 / DI2 / DO7"}
            Text {visible:arg1.visible;color:WorkbenchStyle.ink;text:page.group==="actions"?page.t("触发条件"):page.t("输入或依赖")}
            WorkbenchComboBox {id:arg1;objectName:"graphArg1";visible:["nodes","actions"].indexOf(page.group)>=0;Layout.fillWidth:true;model:page.refsOne(page.group,opBox.currentText)}
            Text {visible:arg2.visible;color:WorkbenchStyle.ink;text:page.t("目标或第二依赖")}
            WorkbenchComboBox {id:arg2;objectName:"graphArg2";visible:model.length>0 || ["and","or","set","clear","pulse","stop"].indexOf(opBox.currentText)>=0;Layout.fillWidth:true;model:page.refsTwo(page.group,opBox.currentText)}
            Text {visible:logNote.visible;text:"自定义日志说明";color:WorkbenchStyle.ink}
            FluTextBox {id:logNote;objectName:"graphLogText";visible:opBox.currentText==="log";Layout.fillWidth:true;placeholderText:"可选，不改报警或阀状态";maximumLength:48}
            Text {visible:logCapture.visible;text:"记录当时读数";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:logCapture;objectName:"graphLogCapture";visible:opBox.currentText==="log";Layout.fillWidth:true;model:[""].concat(page.options("inputs"))}
            Text {visible:argNumber.visible;color:WorkbenchStyle.ink;text:page.group==="inputs"?page.t("样本有效期（ms）"):page.group==="outputs"?page.t("输出限时（ms）"):(["ge","eq"].indexOf(opBox.currentText)>=0?page.t("比较值（输入单位）"):page.t("时长（ms）"))}
            FluSpinBox {id:argNumber;objectName:"graphNumber";visible:["inputs","outputs"].indexOf(page.group)>=0||["ge","eq","held","pulse","outputAge"].indexOf(opBox.currentText)>=0
                Layout.fillWidth:true;from:-1000000;to:86400000;value:1000;editable:true}
            Text {visible:annotation.visible;color:WorkbenchStyle.ink;text:page.t("事件代码")}
            FluTextBox {id:annotation;objectName:"graphAnnotation";visible:page.group==="actions"&&["log","alarm"].indexOf(opBox.currentText)>=0;Layout.fillWidth:true;maximumLength:40;placeholderText:"USER.ALARM_CONTEXT"}
        }
        RowLayout {
            WorkbenchButton {text:page.t("添加");objectName:"graphAdd";onClicked:page.put("add")}
            WorkbenchButton {text:page.t("更新选中项");objectName:"graphUpdate";disabled:page.selected<0;onClicked:page.put("update")}
            WorkbenchButton {text:page.t("删除选中项");objectName:"graphRemove";disabled:page.selected<0 || page.rowPending;onClicked:page.put("remove")}
            WorkbenchButton {text:page.t("放弃未提交行");objectName:"graphDiscardRow";visible:page.rowPending;onClicked:page.discardRow()}
        }
        Text {Layout.fillWidth:true;visible:page.rowPending;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:page.t("这一行尚未加入流程。添加、更新或放弃后才能应用和交接。") }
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
            FluSpinBox {id:until;objectName:"graphEnd";onValueChanged:page.staleResult();editable:true;from:0;to:10000000;value:1000;stepSize:scan.value}
        }
        RowLayout {
            WorkbenchButton {text:page.t("加入样本");objectName:"graphAppend";onClicked:page.frames=page.frames.concat([{timeMs:at.value,physical:channel.currentText,value:unknown.checked?null:sample.value}])}
            WorkbenchButton {text:page.t("清空样本");onClicked:{page.frames=[];page.result=null}}
            WorkbenchButton {text:page.t("回放");objectName:"graphReplay";primary:true;onClicked:page.replay()}
        }
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;text:page.t("样本数")+" · "+page.frames.length}
        Text {Layout.fillWidth:true;visible:!!page.result;text:page.result?(page.result.ok?page.t("回放已执行，不等同验收通过"):page.t("仿真失败（部分记录）")):"";color:page.result&&page.result.ok?WorkbenchStyle.ink:WorkbenchStyle.danger}
        Text {Layout.fillWidth:true;visible:page.result&&page.result.journal&&page.result.journal.omittedRecords>0
            text:visible?page.t("显示记录已达上限，未显示")+" · "+page.result.journal.omittedRecords:"";color:WorkbenchStyle.muted}
        Repeater {model:page.result && page.result.journal?page.result.journal.records.slice(-32):[]
            Text {required property var modelData;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.ink
                text:modelData.timeMs+" ms    "+modelData.event+"    "+modelData.detail;textFormat:Text.PlainText}}
    }
}
