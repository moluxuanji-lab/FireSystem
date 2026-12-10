pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import QtQuick.Layouts
import FluentUI
import "../components"

WorkbenchPage {
    id: page
    objectName: "projectProfilePage"
    property var service: null
    readonly property var i18n: service ? service.i18n : null
    property string messageKey: ""
    property bool bad: false
    property var bindings: []
    property int owningEpoch: -1
    property string mappingBase: ""
    readonly property bool mappingPending: mappingBase!=="" && JSON.stringify(mappingValues())!==mappingBase
    function mappingValues(){return [bus.currentIndex,key.text,bytePos.value,codec.currentIndex,logical.currentIndex]}
    function resetMappingBase(){mappingBase=JSON.stringify(mappingValues())}
    function restoreMapping(v){bus.currentIndex=v[0];key.text=v[1];bytePos.value=v[2];codec.currentIndex=v[3];logical.currentIndex=v[4]}
    readonly property var controls: [projectId,projectName,mode,ip,mask,gateway,canRate,allowIds,baud,bits,parity,stops]
    function raw(){return controls.map(c=>c.currentIndex!==undefined?c.currentIndex:c.text)}
    function restoreDraft(){
        if(!service)return
        fill(service.activeOfflineProject);owningEpoch=service.draftEpoch
        const draft=service.uiDraft("project");if(draft.bindings!==undefined)bindings=draft.bindings
        resetMappingBase()
        if(draft.mapping){restoreMapping(draft.mapping.values);mappingBase=draft.mapping.baseline}
        const x=draft.values
        if(!x||x.length!==controls.length)return
        for(let i=0;i<x.length;i++){const c=controls[i];if(c.currentIndex!==undefined)c.currentIndex=x[i];else c.text=x[i]}
    }
    function rememberForm() {
        if (!service || owningEpoch<0) return
        const current=readForm()
        service.keepUiDraft("project",owningEpoch,{values:raw(),bindings:bindings,
            dirty:mappingPending || !current || service.projectFormDirty(current),
            mapping:mappingPending?{values:mappingValues(),baseline:mappingBase}:null})
    }
    Component.onDestruction: rememberForm()
    function t(k) { return i18n ? i18n.t(k, i18n.revision) : k }
    function setMessage(ok, key) { bad = !ok; messageKey = key }
    function fill(p) {
        if (!p || !p.ethernet) return
        bindings=p.rxMap || [];
        projectId.text = p.projectId; projectName.text = p.name
        mode.currentIndex = p.ethernet.mode === "dhcp" ? 0 : 1
        ip.text = p.ethernet.address || ""; mask.text = p.ethernet.mask || ""; gateway.text = p.ethernet.gateway || ""
        canRate.currentIndex = canRate.model.indexOf(p.can.bitrate)
        allowIds.text = p.can.allow.map(e => (e.extended ? "X:" : "S:") + e.id.toString(16).toUpperCase()).join(", ")
        baud.currentIndex = baud.model.indexOf(p.rs485.baud)
        bits.currentIndex = bits.model.indexOf(p.rs485.dataBits)
        parity.currentIndex = parity.model.indexOf(p.rs485.parity)
        stops.currentIndex = stops.model.indexOf(p.rs485.stopBits)
        resetMappingBase()
    }
    function readForm() {
        let allow = []
        if (allowIds.text.trim()) {
            for (const token of allowIds.text.split(",")) {
                const match = /^([SX]):([0-9A-Fa-f]{1,8})$/.exec(token.trim())
                if (!match) return null
                allow.push({extended:match[1] === "X", id:parseInt(match[2],16)})
            }
        }
        const current = service.activeOfflineProject
        const out={format:"firesystem.offline-project",version:1,projectId:projectId.text,name:projectName.text,
                ethernet:mode.currentIndex === 0 ? {mode:"dhcp"} :
                    {mode:"static",address:ip.text.trim(),mask:mask.text.trim(),gateway:gateway.text.trim()},
                can:{bitrate:canRate.model[canRate.currentIndex],allow:allow},
                rs485:{baud:baud.model[baud.currentIndex],dataBits:bits.model[bits.currentIndex],
                    parity:parity.currentText,stopBits:stops.model[stops.currentIndex]},workflow:current.workflow}
        if(bindings.length)out.rxMap=bindings
        return out
    }
    function applyForm() {
        if(mappingPending){setMessage(false,"请先加入或放弃正在编辑的接收映射");return false}
        const p=readForm()
        if (!p) { setMessage(false,"CAN 参数或允许 ID 无效"); return false }
        const r=service.applyProjectDomain("project",p)
        setMessage(r.ok,r.ok ? "已应用到本地模拟工程" : r.error)
        if(r.ok)owningEpoch=service.draftEpoch
        return r.ok
    }
    function readFile(url) {
        const r=service.importOfflineProject(url)
        setMessage(r.ok, r.ok ? "已载入离线工程" : r.error)
        if (r.ok){fill(service.activeOfflineProject);owningEpoch=service.draftEpoch}
        return r.ok
    }
    Component.onCompleted: restoreDraft()
    FileDialog { id: openDialog; fileMode: FileDialog.OpenFile; nameFilters: ["JSON (*.json)"]; onAccepted: page.readFile(selectedFile) }
    FileDialog {
        id: saveDialog; fileMode: FileDialog.SaveFile; defaultSuffix:"json"; nameFilters:["JSON (*.json)"]
        onAccepted: {
            const p = page.readForm()
            if (!p) { page.setMessage(false,"CAN 参数或允许 ID 无效"); return }
            const r=page.service.exportOfflineProject(selectedFile,p)
            page.setMessage(r.ok, r.ok ? "已保存离线工程" : r.error)
        }
    }
    PageHeader { service:page.service; parentLabel:page.t("工程配置");parentPage:"engineering";pageTitle:page.t("参数配置") }
    SectionCard {
        Layout.fillWidth:true; title:page.t("离线工程"); glyph:"folder"
        Text { Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.t("仅编辑本地工程。切页保留本次草稿；应用后才会更新工程，另存可保留到下次使用。") }
        GridLayout {
            Layout.fillWidth:true;columns:2
            Text { text:page.t("工程标识");color:WorkbenchStyle.ink }
            FluTextBox { id:projectId;objectName:"offlineProjectId";Layout.fillWidth:true;maximumLength:48 }
            Text { text:page.t("工程名称");color:WorkbenchStyle.ink }
            FluTextBox { id:projectName;objectName:"offlineProjectName";Layout.fillWidth:true;maximumLength:64 }
        }
        RowLayout {
            property var entries:page.service?page.service.simulationTemplates():[]
            id:templates
            WorkbenchComboBox {id:catalog;objectName:"projectTemplate";model:templates.entries.map(e=>e.title);Layout.fillWidth:true}
            WorkbenchButton {text:page.t("从模板建立离线工程");objectName:"applyTemplate"
                onClicked:{
                    if(catalog.currentIndex<0)return
                    const loaded=page.service.readSimulationTemplate(templates.entries[catalog.currentIndex].id)
                    if(!loaded.ok){page.setMessage(false,loaded.error);return}
                    const a=page.service.activateOfflineProject(loaded.project);if(a.ok){page.fill(loaded.project);page.owningEpoch=page.service.draftEpoch}
                    page.setMessage(a.ok,a.ok?"已应用到本地模拟工程":a.error)
                }
            }
        }
        Flow {
            Layout.fillWidth:true; spacing:8
            WorkbenchButton { text:page.t("打开工程");onClicked:openDialog.open() }
            WorkbenchButton { text:page.t("另存工程");onClicked:saveDialog.open() }
            WorkbenchButton { objectName:"applyOfflineProfile";text:page.t("本地应用");primary:true;onClicked:page.applyForm() }
        }
        Text { visible:page.messageKey!=="";Layout.fillWidth:true;wrapMode:Text.Wrap;text:page.t(page.messageKey);color:page.bad?WorkbenchStyle.danger:WorkbenchStyle.good }
    }
    SectionCard {
        Layout.fillWidth:true; title:"Ethernet"
        GridLayout {
            Layout.fillWidth:true; columns:2
            Text { text:page.t("地址模式");color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:mode;objectName:"ethernetMode";model:["DHCP","Static IPv4"] }
            Text { visible:mode.currentIndex===1;text:"IPv4";color:WorkbenchStyle.ink }
            FluTextBox { id:ip;objectName:"staticIp";visible:mode.currentIndex===1;Layout.fillWidth:true;placeholderText:"192.168.10.2" }
            Text { visible:mode.currentIndex===1;text:page.t("子网掩码");color:WorkbenchStyle.ink }
            FluTextBox { id:mask;objectName:"staticMask";visible:mode.currentIndex===1;Layout.fillWidth:true;placeholderText:"255.255.255.0" }
            Text { visible:mode.currentIndex===1;text:page.t("网关");color:WorkbenchStyle.ink }
            FluTextBox { id:gateway;objectName:"staticGateway";visible:mode.currentIndex===1;Layout.fillWidth:true;placeholderText:"192.168.10.1" }
        }
    }
    SectionCard {
        Layout.fillWidth:true;title:"CAN"
        GridLayout {
            Layout.fillWidth:true;columns:2
            Text { text:"bit/s";color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:canRate;objectName:"canBitrate";model:[125000,250000,500000,1000000] }
            Text { text:page.t("允许 ID");color:WorkbenchStyle.ink }
            FluTextBox { id:allowIds;objectName:"canAllowIds";Layout.fillWidth:true;placeholderText:"S:123, X:18FF0123";maximumLength:1024 }
        }
        Text { Layout.fillWidth:true;wrapMode:Text.Wrap;text:page.t("S 表示标准帧，X 表示扩展帧，ID 为十六进制。空列表不接收模拟帧。");color:WorkbenchStyle.muted }
    }
    SectionCard {
        Layout.fillWidth:true;title:"RS-485"
        GridLayout {
            Layout.fillWidth:true;columns:2
            Text { text:page.t("波特率");color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:baud;objectName:"serialBaud";model:[1200,2400,4800,9600,19200,38400,57600,115200] }
            Text { text:page.t("数据位");color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:bits;model:[7,8] }
            Text { text:page.t("校验");color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:parity;model:["none","even","odd"] }
            Text { text:page.t("停止位");color:WorkbenchStyle.ink }
            WorkbenchComboBox { id:stops;model:[1,2] }
        }
    }
    SectionCard {
        Layout.fillWidth:true;title:"接收数据 → 流程输入（模拟）"
        Text { Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:"把通过接收列表的 CAN 帧或串口模拟载荷中的字段接到逻辑输入。偏移从 0 开始；不匹配或截断的数据不会刷新读数。" }
        GridLayout {Layout.fillWidth:true;columns:2
            Text {text:"来源";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:bus;objectName:"bindingBus";Layout.fillWidth:true;model:["标准 CAN","扩展 CAN","RS-485 模拟载荷"]}
            Text {text:bus.currentIndex===2?"串口站号（十进制）":"CAN ID（0x 十六进制，或十进制）";color:WorkbenchStyle.ink}
            FluTextBox {id:key;objectName:"bindingAddress";Layout.fillWidth:true;text:"0x321";maximumLength:10}
            Text {text:"首字节偏移";color:WorkbenchStyle.ink}
            FluSpinBox {id:bytePos;objectName:"bindingOffset";from:0;to:bus.currentIndex===2?31:7;editable:true}
            Text {text:"字段格式";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:codec;objectName:"bindingCodec";Layout.fillWidth:true;model:["u8","i16le","bit0","bit1","bit2","bit3","bit4","bit5","bit6","bit7"]}
            Text {text:"目标逻辑输入";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:logical;objectName:"bindingInput";Layout.fillWidth:true;model:page.service&&page.service.activeOfflineProject.workflow&&page.service.activeOfflineProject.workflow.inputs?page.service.activeOfflineProject.workflow.inputs.map(r=>r.id):[]}
        }
        WorkbenchButton {objectName:"bindingAdd";text:"添加／替换该输入映射";disabled:logical.currentIndex<0;onClicked:{
            if(!(bus.currentIndex===2 ? /^[0-9]{1,3}$/.test(key.text.trim()) : /^(0x[0-9a-f]{1,8}|[0-9]{1,9})$/i.test(key.text.trim()))){page.setMessage(false,"帧 ID 或串口站号无效");return}
            const b={source:["std","ext","rs485"][bus.currentIndex],id:Number(key.text),offset:bytePos.value,codec:codec.currentText,input:logical.currentText}
            page.bindings=page.bindings.filter(r=>r.input!==b.input).concat([b])
            page.resetMappingBase()
        }}
        WorkbenchButton {objectName:"bindingDiscard";text:page.t("放弃未提交映射");visible:page.mappingPending
            onClicked:page.restoreMapping(JSON.parse(page.mappingBase))}
        Text {visible:page.mappingPending;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:page.t("这一行尚未加入工程。先加入或放弃，再应用和交接。")}
        Repeater {model:page.bindings;delegate:RowLayout {
            required property var modelData
            Layout.fillWidth:true
            Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.ink;text:modelData.source+" "+(modelData.source==="rs485"?modelData.id:"0x"+Number(modelData.id).toString(16).toUpperCase())+" ["+modelData.offset+", "+modelData.codec+"] → "+modelData.input}
            WorkbenchButton {text:"移除";onClicked:page.bindings=page.bindings.filter(r=>r.input!==modelData.input)}
        }}
        WorkbenchButton {objectName:"applyBindingsHere";text:"应用工程参数与输入映射";onClicked:page.applyForm()}
        Text {visible:page.messageKey!=="";Layout.fillWidth:true;wrapMode:Text.Wrap;text:page.t(page.messageKey);color:page.bad?WorkbenchStyle.danger:WorkbenchStyle.muted}
    }

}
