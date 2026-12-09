pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Dialogs
import QtQuick.Layouts
import FluentUI
import "../components"

WorkbenchPage {
    id: page
    objectName: "virtualWorkbenchPage"
    property var service
    property string route: "monitor"
    readonly property var bench: service ? service.virtualBench : ({})
    readonly property bool online: !!bench.connected
    readonly property string title: route==="upgrade"?"J-Link 编程器":route==="protocol"?"ZLG CAN 与串口":route==="terminal"?"Telnet 终端":"虚拟设备监控"
    property string latest: ""
    property bool rejected:false
    property url binaryFile
    function run(verb,data) {
        const r=service.virtualAction(verb,data||{})
        rejected=!r.ok
        latest=r.ok?(r.lines?r.lines.join("\n"):r.readbackSha256?"读回 SHA-256："+r.readbackSha256:"完成"):String(r.error)
        if(r.error==="project-accepted-readback-unconfirmed")latest="模拟控制器已确认收下工程，但读回未核实；请重新连接后先读取状态，不要重复提交。"
        if(r.journalSaved===false)latest+=" · 审计未保存："+r.journalError
        return r
    }
    function mode(){return ["ok","failure","timeout","missing","cancel","unplug"][outcome.currentIndex]||"ok"}
    function fmt(r){return r.lines?r.lines.join("\n"):r.error||r.readbackSha256||"完成"}
    readonly property bool mismatch:!!bench.targetProject && service && (bench.targetProject!==service.activeOfflineProject.projectId || bench.targetDigest!==service.activeProjectDigest)
    onRouteChanged:{latest="";rejected=false;if(outcome)outcome.currentIndex=0}
    PageHeader { service:page.service;parentLabel:page.route==="protocol"?"工程配置":"维护工作台";pageTitle:page.title }
    SectionCard {
        Layout.fillWidth:true;title:"隔离模拟会话";glyph:"network"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.ink;font.weight:Font.DemiBold
            text:(page.online?"已连接 · 本地模拟":"未连接 · 本地模拟")+"    桌面："+(page.service?page.service.activeOfflineProject.name:"—")}
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:page.mismatch?WorkbenchStyle.danger:WorkbenchStyle.muted
            text:page.mismatch?"桌面工程已改变；下方是上次装载的“"+page.bench.targetName+"”的快照，不是当前桌面工程。":"控制器："+(page.bench.targetName||"未载入工程")+"    ·    无物理连接"}
        Text {visible:page.online&&!!page.bench.targetProject;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:"控制器版本 "+(page.bench.targetDigest||"").slice(0,12)+"    当前桌面版本 "+(page.service?page.service.activeProjectDigest.slice(0,12):"—")}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {objectName:"benchConnect";text:page.online?"断开模拟":"启动模拟";primary:!page.online;onClicked:page.run(page.online?"disconnect":"start")}
            WorkbenchButton {objectName:"benchInstall";text:"载入当前工程到模拟器";disabled:!page.online;onClicked:page.run("install",{outcome:page.mode()})}
        }
    }
    component Receipt: Text {
        Layout.fillWidth:true;visible:page.latest!=="";textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:page.rejected?WorkbenchStyle.danger:WorkbenchStyle.ink
        text:(page.rejected?"本次未完成：":"本次回执：")+page.latest
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="monitor"||page.route==="overview";title:"身份与实时快照";glyph:"pulse"
        KeyValueList {Layout.fillWidth:true;items:[
            {label:"设备后端",value:page.bench.identity?.backend||"—"},
            {label:"芯片唯一 ID",value:page.online?"模拟器不提供真实芯片 ID":"—"},
            {label:"配置代号 / 模拟时刻",value:page.bench.status?.summary?page.bench.status.summary.generation+" / "+page.bench.status.summary.time+" ms":"—"}]}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {objectName:"benchStatus";text:"读取快照";disabled:!page.online;onClicked:page.run("status")}
            WorkbenchButton {text:"能力边界";disabled:!page.online;onClicked:page.run("terminal",{line:"caps"})}
            WorkbenchButton {text:"通信参数读回";disabled:!page.online;onClicked:page.run("links")}
        }
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;text:page.bench.status?.capturedUtc?"快照读取于 "+page.bench.status.capturedUtc:"尚未读取快照"}
        Repeater {model:page.bench.status?.rows||[]
            Text {required property var modelData;Layout.fillWidth:true;color:WorkbenchStyle.ink;text:(modelData.logical||modelData.type+" "+modelData.index)+(modelData.physical?" · "+modelData.physical:"")+"    "+(modelData.known?String(modelData.value??modelData.command):"未知 · 无有效采样")}}
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="monitor";title:"执行离线工况";glyph:"flow"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"暂存样本后由虚拟控制器自行推进扫描，不调用物理 I/O。未映射或过期样本不当成零。"}
        GridLayout {Layout.fillWidth:true;columns:2
            Text {text:"已装载的输入";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:pins;objectName:"benchPins";Layout.fillWidth:true;model:(page.bench.inputMap||[]).map(x=>x.physical+" · "+x.id)}
            Text {text:"样本值";color:WorkbenchStyle.ink}
            RowLayout {FluSpinBox {id:sv;objectName:"benchValue";editable:true;from:-1000000;to:1000000} CheckBox {id:off;text:"无效 / 离线"}}
            Text {text:"控制器扫描次数";color:WorkbenchStyle.ink}
            FluSpinBox {id:steps;objectName:"benchScans";from:1;to:2000;value:1;editable:true}
        }
        Flow {Layout.fillWidth:true;spacing:6
            WorkbenchButton {objectName:"benchSample";text:"暂存输入";disabled:!page.online||pins.currentIndex<0;onClicked:page.run("sample",{physical:page.bench.inputMap[pins.currentIndex].physical,value:sv.value,offline:off.checked})}
            WorkbenchButton {objectName:"benchRun";text:"让模拟控制器执行";disabled:!page.online||!page.bench.targetProject;onClicked:{
                const r=page.run("run",{scans:steps.value});if(r.ok)page.service.virtualAction("status",{})
            }}
        }
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="upgrade";title:"镜像校验与模拟编程";glyph:"up"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"只向虚拟探针的易失内存写入并读回校验；未调用 SEGGER SDK，不是实板烧写结果。"}
        Text {Layout.fillWidth:true;elide:Text.ElideMiddle;color:WorkbenchStyle.ink;text:page.binaryFile.toString()||"未选择本地 .bin，将使用内置演示镜像"}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {text:"选择 .bin";onClicked:file.open()}
            WorkbenchButton {objectName:"benchProgram";text:"模拟写入并校验";disabled:!page.online;primary:true;onClicked:page.run("program",{file:page.binaryFile,fixture:!page.binaryFile.toString(),outcome:page.mode()})}
        }
        Receipt {}
        Text {Layout.fillWidth:true;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted;text:"最后核实的镜像："+(page.bench.firmwareSha256||"—")}
        FileDialog {id:file;fileMode:FileDialog.OpenFile;nameFilters:["Firmware (*.bin)"];onAccepted:page.binaryFile=selectedFile}
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="protocol";title:"模拟总线输入";glyph:"network"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"向虚拟接收端注入一个经典 CAN 帧，检查总线速率及接收列表。没有物理 CAN 发送。"}
        GridLayout {Layout.fillWidth:true;columns:2
            Text {text:"标识符（十六进制）";color:WorkbenchStyle.ink}
            FluTextBox {id:canId;objectName:"benchCanId";Layout.fillWidth:true;text:"123";maximumLength:8}
            Text {text:"ID 格式";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:canType;Layout.fillWidth:true;model:["标准（11 位）","扩展（29 位）"]}
            Text {text:"位速率（bit/s）";color:WorkbenchStyle.ink}
            WorkbenchComboBox {id:rate;Layout.fillWidth:true;model:[125000,250000,500000,1000000];currentIndex:1}
            Text {text:"数据（0–8 字节）";color:WorkbenchStyle.ink}
            FluTextBox {id:data;Layout.fillWidth:true;text:"01 02";maximumLength:23}
        }
        Flow {Layout.fillWidth:true;spacing:6
            WorkbenchButton {objectName:"benchCanList";text:"列出模拟接口";disabled:!page.online;onClicked:page.run("can-list",{outcome:page.mode()})}
            WorkbenchButton {objectName:"benchCanOpen";text:page.bench.canChannelOpen?"关闭 CAN0":"打开模拟 CAN0";disabled:!page.online;onClicked:page.run(page.bench.canChannelOpen?"can-close":"can-open",{bitrate:rate.model[rate.currentIndex],outcome:page.mode()})}
        }
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;text:page.bench.canChannelOpen?"CAN0 · 已开启 · "+page.bench.canRate+" bit/s":"虚拟 CAN0 已关闭 · 未装载真实驱动"}
        WorkbenchButton {objectName:"benchCan";text:"注入虚拟 CAN 帧";disabled:!page.online||!page.bench.canChannelOpen;onClicked:{
            if(!/^[0-9a-fA-F]{1,8}$/.test(canId.text)){page.rejected=true;page.latest="ID 须为十六进制";return}
            page.run("can",{id:parseInt(canId.text,16),extended:canType.currentIndex===1,payload:data.text,bitrate:rate.model[rate.currentIndex],outcome:page.mode()})
        }}
        Receipt {}
        WorkbenchButton {text:"从控制器读回最后接收帧";disabled:!page.online||!page.bench.canChannelOpen;onClicked:page.run("can-last")}
        Text {text:"RS-485 对端帧格式";color:WorkbenchStyle.ink;font.weight:Font.DemiBold}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchComboBox {id:baud;model:[9600,19200,38400,57600,115200]}
            WorkbenchComboBox {id:bits;model:[7,8];currentIndex:1}
            WorkbenchComboBox {id:parity;model:["无校验","奇校验","偶校验"]}
            WorkbenchComboBox {id:stops;model:[1,2]}
            WorkbenchButton {objectName:"benchSerial";text:"检查帧格式";disabled:!page.online;onClicked:page.run("serial",{baud:baud.model[baud.currentIndex],bits:bits.model[bits.currentIndex],parity:parity.currentIndex,stop:stops.model[stops.currentIndex],outcome:page.mode()})}
        }
        RowLayout {Layout.fillWidth:true
            FluSpinBox {id:addr485;objectName:"benchSerialAddr";from:1;to:247;value:1;editable:true}
            FluTextBox {id:data485;objectName:"benchSerialData";Layout.fillWidth:true;placeholderText:"串口模拟载荷（十六进制）";maximumLength:95}
            WorkbenchButton {objectName:"benchSerialFrame";text:"注入串口载荷";disabled:!page.online;onClicked:page.run("serial-frame",{baud:baud.model[baud.currentIndex],bits:bits.model[bits.currentIndex],parity:parity.currentIndex,stop:stops.model[stops.currentIndex],address:addr485.value,payload:data485.text,outcome:page.mode()})}
        }
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="terminal";title:"只读终端";glyph:"terminal"
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;text:"本地模拟 Telnet 会话，不连接 TCP。可输入 help、id、status、links、caps 或 events；不执行系统命令。"}
        RowLayout {Layout.fillWidth:true
            FluTextBox {id:line;objectName:"benchTerminalLine";Layout.fillWidth:true;text:"id";maximumLength:80;onAccepted:submit.clicked()}
            WorkbenchButton {id:submit;objectName:"benchTerminalSend";text:"执行只读命令";disabled:!page.online;onClicked:page.run("terminal",{line:line.text,outcome:page.mode()})}
        }
    }
    Receipt {visible:page.route==="terminal"&&page.latest!==""}
    SectionCard {Layout.fillWidth:true;title:"回执与审计";glyph:"log"
        FileDialog {id:exportDialog;fileMode:FileDialog.SaveFile;defaultSuffix:"json";nameFilters:["Simulation log (*.json)"];onAccepted:{const r=page.service.exportVirtualJournal(selectedFile);page.rejected=!r.ok;page.latest=r.ok?"模拟日志已导出":r.error}}
        WorkbenchButton {objectName:"benchExport";text:"导出模拟审计日志";disabled:!(page.bench.events||[]).length;onClicked:exportDialog.open()}
        RowLayout {Layout.fillWidth:true
            Text {color:WorkbenchStyle.muted;text:"模拟结果注入"}
            WorkbenchComboBox {id:outcome;objectName:"benchOutcome";Layout.fillWidth:true;model:["正常返回","模拟失败","模拟超时","模拟工具缺失","模拟取消","模拟拔出"]}
        }
        Text {objectName:"benchReceipt";Layout.fillWidth:true;visible:page.latest!=="";text:page.latest;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:page.rejected?WorkbenchStyle.danger:WorkbenchStyle.ink}
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;text:"操作按发生顺序编号，仅显示最近 12 条。此会话已淘汰 "+(page.bench.omitted||0)+" 条。"}
        Repeater {model:(page.bench.events||[]).slice(-12).reverse()
            ColumnLayout {required property var modelData;Layout.fillWidth:true;spacing:3
                Text {color:WorkbenchStyle.ink;text:"#"+modelData.sequence+"    "+modelData.operation+"    "+(modelData.ok?"已执行":"未完成")}
                Text {Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted;text:modelData.recordedUtc+"    "+page.fmt(modelData.details)}
            }
        }
    }
}
