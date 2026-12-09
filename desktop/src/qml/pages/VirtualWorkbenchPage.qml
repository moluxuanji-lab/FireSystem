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
        return r
    }
    function mode(){return ["ok","failure","timeout"][outcome.currentIndex]||"ok"}
    function fmt(r){return r.lines?r.lines.join("\n"):r.error||r.readbackSha256||"完成"}
    onRouteChanged:{latest="";rejected=false}
    PageHeader { service:page.service;parentLabel:page.route==="protocol"?"工程配置":"维护工作台";pageTitle:page.title }
    SectionCard {
        Layout.fillWidth:true;title:"隔离模拟会话";glyph:"network"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"只连接本地虚拟控制器。不会打开串口、访问网络、连接调试探针或更改物理设备。"}
        KeyValueList {Layout.fillWidth:true;items:[
            {label:"连接",value:page.online?"已连接 · 本地模拟":"未连接"},
            {label:"桌面工程",value:page.service?page.service.activeOfflineProject.name:"—"},
            {label:"控制器已载入",value:page.bench.targetProject||"—"}]}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {objectName:"benchConnect";text:page.online?"断开模拟":"启动模拟";primary:!page.online;onClicked:page.run(page.online?"disconnect":"start")}
            WorkbenchButton {objectName:"benchInstall";text:"载入当前工程到模拟器";disabled:!page.online;onClicked:page.run("install",{outcome:page.mode()})}
        }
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
        Repeater {model:page.bench.status?.rows||[]
            Text {required property var modelData;Layout.fillWidth:true;color:WorkbenchStyle.ink;text:modelData.type+" "+modelData.index+"    "+(modelData.known?String(modelData.value??modelData.command):"未知 · 无有效采样")}}
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="upgrade";title:"镜像校验与模拟编程";glyph:"up"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"只向虚拟探针的易失内存写入并读回校验；未调用 SEGGER SDK，不是实板烧写结果。"}
        Text {Layout.fillWidth:true;elide:Text.ElideMiddle;color:WorkbenchStyle.ink;text:page.binaryFile.toString()||"未选择本地 .bin，将使用内置演示镜像"}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {text:"选择 .bin";onClicked:file.open()}
            WorkbenchButton {objectName:"benchProgram";text:"模拟写入并校验";disabled:!page.online;primary:true;onClicked:page.run("program",{file:page.binaryFile,fixture:!page.binaryFile.toString(),outcome:page.mode()})}
        }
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
        WorkbenchButton {objectName:"benchCan";text:"注入虚拟 CAN 帧";disabled:!page.online;onClicked:{
            if(!/^[0-9a-fA-F]{1,8}$/.test(canId.text)){page.rejected=true;page.latest="ID 须为十六进制";return}
            page.run("can",{id:parseInt(canId.text,16),extended:canType.currentIndex===1,payload:data.text,bitrate:rate.model[rate.currentIndex],outcome:page.mode()})
        }}
        Text {text:"RS-485 对端帧格式";color:WorkbenchStyle.ink;font.weight:Font.DemiBold}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchComboBox {id:baud;model:[9600,19200,38400,57600,115200]}
            WorkbenchComboBox {id:bits;model:[7,8];currentIndex:1}
            WorkbenchComboBox {id:parity;model:["无校验","奇校验","偶校验"]}
            WorkbenchComboBox {id:stops;model:[1,2]}
            WorkbenchButton {objectName:"benchSerial";text:"检查帧格式";disabled:!page.online;onClicked:page.run("serial",{baud:baud.model[baud.currentIndex],bits:bits.model[bits.currentIndex],parity:parity.currentIndex,stop:stops.model[stops.currentIndex],outcome:page.mode()})}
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
    SectionCard {Layout.fillWidth:true;title:"回执与审计";glyph:"log"
        RowLayout {Layout.fillWidth:true
            Text {color:WorkbenchStyle.muted;text:"模拟结果注入"}
            WorkbenchComboBox {id:outcome;objectName:"benchOutcome";Layout.fillWidth:true;model:["正常返回","模拟失败","模拟超时"]}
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
