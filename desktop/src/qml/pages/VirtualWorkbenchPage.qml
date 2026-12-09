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
    readonly property var providers:service?service.maintenanceTools:({})
    readonly property bool toolsPage:["upgrade","protocol","terminal"].includes(route)
    readonly property bool externalProvider:toolsPage&&!!providers.route&&providers.route!=="virtual"
    readonly property bool installedProvider:externalProvider&&providers.route==="registered"
    readonly property bool canUseTool:!externalProvider?online:!installedProvider?true:(route==="upgrade"?providers.probeAvailable:route==="terminal"?providers.terminalAvailable:providers.zlgAvailable)
    readonly property bool channelOpen:externalProvider?!!providers.canOpen:!!bench.canChannelOpen
    property string latest: ""
    property bool rejected:false
    property bool auditWarning:false
    property url binaryFile
    function run(verb,data) {
        const useProvider=externalProvider&&["terminal","program","can","can-open","can-close","can-last","can-list"].includes(verb)
        const r=useProvider?service.registeredToolAction(verb,data||{}):service.virtualAction(verb,data||{})
        rejected=!r.ok
        auditWarning=r.journalSaved===false
        latest=r.ok?(r.lines?r.lines.join("\n"):r.readbackSha256?"读回 SHA-256："+r.readbackSha256:"完成"):String(r.error)
        if(r.ok&&r.id!==undefined&&r.payload!==undefined)latest="CAN "+(r.extended?"扩展 ":"标准 ")+"0x"+Number(r.id).toString(16).toUpperCase()+" · "+r.payload
        if(verb==="terminal"&&r.ok&&r.lines)latest=r.lines.join("\n")
                if(r.error==="project-submit-outcome-unknown")latest="未收到提交回执，工程可能已经生效。请重新连接后先读回，不要重复提交。"
        if(r.error==="project-accepted-readback-unconfirmed")latest="模拟控制器已确认收下工程，但读回未核实；请重新连接后先读取状态，不要重复提交。"
        if(verb==="restore-defaults"&&r.ok)latest="已恢复已登记厂配并读回核对 · "+r.deviceReadbackSha256.slice(0,12)
        if(auditWarning)latest+=" · 审计未保存："+r.journalError
        return r
    }
    function mode(){if(installedProvider)return "ok";return ["ok","failure","timeout","missing","cancel","unplug","lost-readback","lost-ack"][outcome.currentIndex]||"ok"}
    function fmt(r){return r.lines?r.lines.join("\n"):r.error||r.readbackSha256||"完成"}
    readonly property bool mismatch:!!bench.targetProject && service && (bench.targetProject!==service.activeOfflineProject.projectId || bench.targetDigest!==service.activeProjectDigest)
    onRouteChanged:{latest="";rejected=false;auditWarning=false;if(outcome)outcome.currentIndex=0}
    PageHeader { service:page.service;parentLabel:page.route==="protocol"?"工程配置":"维护工作台";pageTitle:page.title }
    component FactoryConfirm: Dialog {
        id: confirm
        required property string actionLabel
        required property string detail
        parent: Overlay.overlay
        anchors.centerIn: parent
        width:Math.min(440,Math.max(240,parent?parent.width-32:440))
        modal:true
        focus:true
        padding:20
        closePolicy: Popup.CloseOnEscape
        onOpened:cancelAction.forceActiveFocus()
        background:Rectangle {radius:10;color:WorkbenchStyle.panel;border.color:WorkbenchStyle.line}
        header:Text {text:confirm.title;color:WorkbenchStyle.ink;font.pixelSize:17;font.weight:Font.DemiBold
            leftPadding:20;rightPadding:20;topPadding:18;bottomPadding:4;wrapMode:Text.Wrap;textFormat:Text.PlainText}
        contentItem:Text {text:confirm.detail;color:WorkbenchStyle.ink;font.pixelSize:13;lineHeight:1.25
            wrapMode:Text.WrapAnywhere;textFormat:Text.PlainText}
        footer:RowLayout {
            spacing:8
            Item {Layout.fillWidth:true}
            WorkbenchButton {id:cancelAction;objectName:"benchFactoryDialogCancel";text:"取消"
                Layout.minimumWidth:100;Layout.bottomMargin:16;onClicked:confirm.reject()}
            WorkbenchButton {objectName:"benchFactoryDialogCommit";text:confirm.actionLabel;primary:true
                Layout.minimumWidth:100;Layout.rightMargin:20;Layout.bottomMargin:16;onClicked:confirm.accept()}
        }
    }
    SectionCard {
        visible:page.toolsPage;Layout.fillWidth:true;title:"维护工具来源";glyph:"network"
        WorkbenchComboBox {id:provider;objectName:"maintenanceProvider";Layout.fillWidth:true
            model:["虚拟控制器工作台","隔离客户端联调（本机替身）","已登记维护接口"]
            currentIndex:Math.max(0,["virtual","lab","registered"].indexOf(page.providers.route||"virtual"))
            onActivated:function(i){page.service.selectToolProvider(["virtual","lab","registered"][i]);page.latest="";page.rejected=false}
        }
        Text {objectName:"maintenanceProviderBoundary";Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:!page.externalProvider?"模拟控制器；无物理连接。":page.installedProvider?
                (page.canUseTool?"已登记的维护目标，仅当前工具可用；工程不能指定目标或程序。":"此工具尚未登记驱动、目标及能力；未连接设备。"):
                "联调模式：执行真实进程、驱动接口或 TCP 客户端；目标是本机隔离替身，所有身份和数据均为模拟。"}
    }
    SectionCard {
        visible:!page.externalProvider;Layout.fillWidth:true;title:"隔离模拟会话";glyph:"network"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.ink;font.weight:Font.DemiBold
            text:(page.online?"已连接 · 本地模拟":"未连接 · 本地模拟")+"    桌面："+(page.service?page.service.activeOfflineProject.name:"—")}
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:page.mismatch?WorkbenchStyle.danger:WorkbenchStyle.muted
            text:page.bench.pendingReadback?("工程 "+page.bench.attemptedProject+" · "+(page.bench.installState==="unknown"?"提交结果未知，先读回，勿重复提交":"设备已接收，读回未核实，勿重复提交")):page.mismatch?"桌面工程已改变；下方是上次装载的“"+page.bench.targetName+"”的快照，不是当前桌面工程。":"控制器："+(page.bench.targetName||"未载入工程")+"    ·    无物理连接"}
        Text {visible:page.online&&!!page.bench.targetProject;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:"控制器版本 "+(page.bench.targetDigest||"").slice(0,12)+"    当前桌面版本 "+(page.service?page.service.activeProjectDigest.slice(0,12):"—")}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {objectName:"benchConnect";text:page.online?"断开模拟":"启动模拟";primary:!page.online;onClicked:page.run(page.online?"disconnect":"start")}
            WorkbenchButton {objectName:"benchInstall";text:"载入当前工程到模拟器";disabled:!page.online||page.bench.pendingReadback;onClicked:page.run("install",{outcome:page.mode()})}
            WorkbenchButton {objectName:"benchReconcile";text:"核对已生效工程";visible:page.bench.pendingReadback;disabled:!page.online;onClicked:page.run("reconcile")}
        }
        Text {objectName:"benchInstallOutcome";visible:!!page.bench.attemptedProject;Layout.fillWidth:true;wrapMode:Text.Wrap
            color:page.bench.installState==="verified"?WorkbenchStyle.muted:WorkbenchStyle.danger
            text:({verified:"已读回确认", rejected:"本次提交未接受",unknown:"提交结果未知：先重连读回，不要重复提交","accepted-unverified":"已接收，但读回未核实：先重连读回，不要重复提交","observed-empty":"已读回：控制器当前没有已装入的工程","observed-different":"已读回：当前工程与尝试提交的不一致"})[page.bench.installState]||""}
    }
    component Receipt: Text {
        Layout.fillWidth:true;visible:page.latest!=="";textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:page.rejected||page.auditWarning?WorkbenchStyle.danger:WorkbenchStyle.ink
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
        RowLayout {
            Layout.fillWidth:true
            WorkbenchButton {objectName:"benchProvisionDefaults";visible:!page.online;text:page.bench.factoryProjectId?"更换已登记的模拟厂配":"登记当前工程为模拟厂配";
                disabled:page.bench.pendingReadback;onClicked:{approveFactory.imageDigest=page.service.activeProjectDigest;approveFactory.imageName=page.service.activeOfflineProject.name;approveFactory.open()}}
            Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.bench.factoryProjectId?"已登记厂配："+page.bench.factoryProjectName:"未登记厂配；不能执行恢复出厂。"}
        }
        FactoryConfirm {
            id:approveFactory
            objectName:"benchProvisionDefaultsConfirm"
            property string imageDigest
            property string imageName
            title:"登记模拟厂配"
            actionLabel:"登记厂配"
            detail:"厂配工程："+imageName+"\nSHA-256："+imageDigest+"\n只登记这一版本，不安装工程，也不操作真实设备。以后编辑桌面工程不会改变此厂配。"
            onAccepted:page.run("provision-factory",{confirmed:true,expectedDigest:imageDigest})
        }
        RowLayout {visible:page.online&&!!page.bench.factoryProjectName
            Layout.fillWidth:true
            WorkbenchButton {objectName:"benchDefaults";text:"恢复出厂配置（模拟）";disabled:page.bench.pendingReadback;onClicked:restore.open()}
            Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:"出厂基线："+(page.bench.factoryProjectName||"—")+"。不修改桌面工程。"}
        }
        FactoryConfirm {
            id:restore
            objectName:"benchDefaultsConfirm"
            title:"恢复模拟设备的出厂配置"
            actionLabel:"恢复配置"
            detail:"恢复到："+(page.bench.factoryProjectName||"—")+"\n将覆盖模拟设备的当前配置，完成后自动读回核对。不会修改桌面工程，也不会操作真实设备。"
            onAccepted:page.run("restore-defaults",{confirmed:true,outcome:page.mode()})
        }
        Text {objectName:"benchAuditWarning";visible:page.auditWarning;Layout.fillWidth:true
            wrapMode:Text.WrapAnywhere;textFormat:Text.PlainText;color:WorkbenchStyle.danger;text:page.latest}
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
        Layout.fillWidth:true;visible:page.route==="upgrade";title:page.installedProvider?"已登记目标 · 设备写入与校验":page.externalProvider?"隔离联调 · 探针客户端":"镜像校验与模拟编程";glyph:"up"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.installedProvider?"会向已登记设备写入已批准的镜像。请按现场规程核对目标及应用分区；无演示镜像。":page.externalProvider?"独立进程替身，仅验证客户端，不连接真实设备。":"只向虚拟探针写入并读回，不连接真实设备。"}
        Text {Layout.fillWidth:true;elide:Text.ElideMiddle;color:WorkbenchStyle.ink;text:page.binaryFile.toString()||(page.installedProvider?"请先选择已批准的本地 .bin，无演示镜像":"未选择本地 .bin，将使用内置演示镜像")}
        Flow {Layout.fillWidth:true;spacing:8
            WorkbenchButton {text:"选择 .bin";onClicked:file.open()}
            WorkbenchButton {objectName:"benchProgram";text:page.installedProvider?"写入已登记镜像并校验":page.externalProvider?"运行探针替身并校验":"模拟写入并校验";disabled:!page.canUseTool||(page.installedProvider&&!page.binaryFile.toString());primary:true;onClicked:page.run("program",{file:page.binaryFile,fixture:!page.binaryFile.toString(),outcome:page.mode()})}
        }
        Receipt {}
        Text {Layout.fillWidth:true;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted;text:"最后核实的镜像："+(page.externalProvider?(page.providers.last?.readbackSha256||"—"):(page.bench.firmwareSha256||"—"))}
        FileDialog {id:file;fileMode:FileDialog.OpenFile;nameFilters:["Firmware (*.bin)"];onAccepted:page.binaryFile=selectedFile}
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="protocol";title:page.externalProvider?"CAN 通道":"模拟总线输入";glyph:"network"
        Text {Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted;text:page.installedProvider?"仅向已登记的维护 CAN 适配器发送。":page.externalProvider?"动态载入本机替身库；独立接收并显示回复，不回显发送数据。":"向虚拟接收端注入一个经典 CAN 帧，检查总线速率及接收列表。没有物理 CAN 发送。"}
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
            WorkbenchButton {objectName:"benchCanList";text:page.externalProvider?"列出登记接口":"列出模拟接口";disabled:!page.canUseTool;onClicked:page.run("can-list",{outcome:page.mode()})}
            WorkbenchButton {objectName:"benchCanOpen";text:page.channelOpen?"关闭 CAN0":"打开 CAN0";disabled:!page.canUseTool;onClicked:page.run(page.channelOpen?"can-close":"can-open",{bitrate:rate.model[rate.currentIndex],outcome:page.mode()})}
        }
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;text:page.channelOpen?"CAN0 · 已开启":"CAN0 · 已关闭"}
        WorkbenchButton {objectName:"benchCan";text:page.installedProvider?"向登记 CAN0 发送":page.externalProvider?"向本机替身发送":"注入虚拟 CAN 帧";disabled:!page.canUseTool||!page.channelOpen;onClicked:{
            if(!/^[0-9a-fA-F]{1,8}$/.test(canId.text)){page.rejected=true;page.latest="ID 须为十六进制";return}
            page.run("can",{id:parseInt(canId.text,16),extended:canType.currentIndex===1,payload:data.text,bitrate:rate.model[rate.currentIndex],outcome:page.mode()})
        }}
        Receipt {}
        WorkbenchButton {objectName:"benchCanRead";text:page.externalProvider?"读取独立接收帧":"从控制器读回最后接收帧";disabled:!page.canUseTool||!page.channelOpen;onClicked:page.run("can-last")}
        Text {visible:!page.externalProvider;text:"RS-485 对端帧格式";color:WorkbenchStyle.ink;font.weight:Font.DemiBold}
        Flow {visible:!page.externalProvider;Layout.fillWidth:true;spacing:8
            WorkbenchComboBox {id:baud;model:[9600,19200,38400,57600,115200]}
            WorkbenchComboBox {id:bits;model:[7,8];currentIndex:1}
            WorkbenchComboBox {id:parity;model:["无校验","奇校验","偶校验"]}
            WorkbenchComboBox {id:stops;model:[1,2]}
            WorkbenchButton {objectName:"benchSerial";text:"检查帧格式";disabled:!page.online;onClicked:page.run("serial",{baud:baud.model[baud.currentIndex],bits:bits.model[bits.currentIndex],parity:parity.currentIndex,stop:stops.model[stops.currentIndex],outcome:page.mode()})}
        }
        RowLayout {visible:!page.externalProvider;Layout.fillWidth:true
            FluSpinBox {id:addr485;objectName:"benchSerialAddr";from:1;to:247;value:1;editable:true}
            FluTextBox {id:data485;objectName:"benchSerialData";Layout.fillWidth:true;placeholderText:"串口模拟载荷（十六进制）";maximumLength:95}
            WorkbenchButton {objectName:"benchSerialFrame";text:"注入串口载荷";disabled:!page.online;onClicked:page.run("serial-frame",{baud:baud.model[baud.currentIndex],bits:bits.model[bits.currentIndex],parity:parity.currentIndex,stop:stops.model[stops.currentIndex],address:addr485.value,payload:data485.text,outcome:page.mode()})}
        }
    }
    SectionCard {
        Layout.fillWidth:true;visible:page.route==="terminal";title:"只读终端";glyph:"terminal"
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;text:page.externalProvider?(page.installedProvider?"固定维护端点；仅只读查询，不执行系统命令。":"仅本机回环 TCP；探针身份带模拟标识。"):"本地模拟 Telnet 会话，不连接 TCP。可输入 help、id、status、links、caps 或 events；不执行系统命令。"}
        Text {objectName:"registeredChipId";visible:page.externalProvider&&!!page.providers.identity?.source;Layout.fillWidth:true;wrapMode:Text.Wrap;color:WorkbenchStyle.muted
            text:(page.installedProvider?"登记设备报告的 UID：":"模拟 UID（测试数据，不是真实芯片）：")+(page.providers.identity?.value||"未提供")}
        RowLayout {Layout.fillWidth:true
            FluTextBox {id:line;objectName:"benchTerminalLine";Layout.fillWidth:true;text:"id";maximumLength:80;onAccepted:submit.clicked()}
            WorkbenchButton {id:submit;objectName:"benchTerminalSend";text:"执行只读命令";disabled:!page.canUseTool;onClicked:page.run("terminal",{line:line.text,outcome:page.mode()})}
        }
    }
    Receipt {visible:page.route==="terminal"&&page.latest!==""}
    SectionCard {Layout.fillWidth:true;title:"回执与审计";glyph:"log"
        FileDialog {id:exportDialog;fileMode:FileDialog.SaveFile;defaultSuffix:"json";nameFilters:["Simulation log (*.json)"];onAccepted:{const r=page.service.exportVirtualJournal(selectedFile);page.rejected=!r.ok;page.latest=r.ok?"模拟日志已导出":r.error}}
        WorkbenchButton {objectName:"benchExport";visible:!page.externalProvider;text:"导出模拟审计日志";disabled:!(page.bench.events||[]).length;onClicked:exportDialog.open()}
        RowLayout {visible:!page.installedProvider;Layout.fillWidth:true
            Text {color:WorkbenchStyle.muted;text:"模拟结果注入"}
            WorkbenchComboBox {id:outcome;objectName:"benchOutcome";Layout.fillWidth:true;model:["正常返回","模拟失败","模拟超时","模拟工具缺失","模拟取消","模拟拔出","载入：确认后读回掉线","载入：提交回执丢失"]}
        }
        Text {objectName:"benchReceipt";Layout.fillWidth:true;visible:page.latest!=="";text:page.latest;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:page.rejected||page.auditWarning?WorkbenchStyle.danger:WorkbenchStyle.ink}
        Text {Layout.fillWidth:true;color:WorkbenchStyle.muted;wrapMode:Text.Wrap;visible:!page.externalProvider;text:"操作按发生顺序编号，仅显示最近 12 条。此会话已淘汰 "+(page.bench.omitted||0)+" 条。"}
        Repeater {model:page.externalProvider?(page.providers.history||[]).slice(-12).reverse():[]
            Text {required property var modelData;Layout.fillWidth:true;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted;text:modelData.utc+" · "+modelData.provider+" · "+modelData.operation+" · "+(modelData.ok?"完成":modelData.error)}
        }
        Repeater {model:page.externalProvider?[]:(page.bench.events||[]).slice(-12).reverse()
            ColumnLayout {required property var modelData;Layout.fillWidth:true;spacing:3
                Text {color:WorkbenchStyle.ink;text:"#"+modelData.sequence+"    "+modelData.operation+"    "+(modelData.ok?"已执行":"未完成")}
                Text {Layout.fillWidth:true;textFormat:Text.PlainText;wrapMode:Text.WrapAnywhere;color:WorkbenchStyle.muted;text:modelData.recordedUtc+"    "+page.fmt(modelData.details)}
            }
        }
    }
}
