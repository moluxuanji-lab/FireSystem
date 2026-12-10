pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import FluentUI
import "../components"

WorkbenchPage {
    id: page
    objectName: "inputMigrationPage"
    property var service
    property var migration: null
    property var history: []
    property string notice: ""
    property bool warning: false
    readonly property var project: service ? service.activeOfflineProject : ({})
    readonly property var inputs: project.workflow?.inputs || []
    readonly property var selected: inputs[choice.currentIndex] || null
    readonly property string revision:service?.activeInputMigrationVersion || ""
    readonly property var kinds: ({condition:"条件节点",capture:"日志采样",can:"CAN 接收映射",
        serial:"RS-485 接收映射",scenario:"验收工况输入",report:"历史结果"})

    function t(k) { return service ? service.i18n.t(k, service.i18n.revision) : k }
    property bool resetting: false
    function resetOutcome() {
        if (resetting) return
        warning=false
        if (migration) {
            discardPreview()
            notice=t("参数已变化，请重新预览")
        } else if (notice!=="") notice=t("修改尚未预览")
    }
    function discardPreview() {
        if (migration) service.cancelInputMigration()
        migration=null
    }
    function preset(userChange) {
        if (userChange) resetOutcome()
        else if (migration) {
            discardPreview()
            warning=true
            notice=t("当前工程已变化，请重新预览")
        }
        resetting=true
        nextId.text=selected?.id || ""
        nextChannel.text=selected?.physical || ""
        resetting=false
    }
    function counts(impacts) {
        const groups=["condition","capture","can","serial","scenario","report"]
        const titles=[t("条件"),t("日志取样"),"CAN","RS-485",t("工况样本"),t("历史结果")]
        return groups.map((g,i)=>titles[i]+" "+impacts.filter(r=>r.kind===g).reduce((n,r)=>n+r.count,0)).join("  ·  ")
    }
    function inspect() {
        if (!selected) return
        const r=service.previewInputMigration(selected.id, nextId.text.trim(), nextChannel.text.trim())
        migration=r.ok ? r : null
        warning=!r.ok
        notice=r.ok ? t("仅预览，尚未改动工程或工况") : r.error
        showResult.restart()
    }
    function commit() {
        if (!migration) return
        const r=service.commitInputMigration(migration.token)
        migration=null
        warning=!r.ok
        notice=r.ok ? t("新版本已保存并打开。原版仍可复开，验收工况请重新运行。") : r.error
        if(r.ok) history=service.inputMigrationHistory()
        showResult.restart()
    }
    function reopen(token, before) {
        const r=service.reopenInputMigration(token, before)
        migration=null
        warning=!r.ok
        notice=r.ok ? t(before ? "已打开迁移前的存档版本" : "已打开迁移后的存档版本") : r.error
        showResult.restart()
    }
    Component.onCompleted: {
        preset(false)
        if(service)history=service.inputMigrationHistory()
    }
    Component.onDestruction: if(service)service.cancelInputMigration()
    Connections {
        target:page.service
        function onOfflineProjectChanged(){ page.preset(false) }
    }
    Timer {
        id:showResult; interval:80
        onTriggered:page.reveal(result)
    }

    PageHeader { service:page.service; parentLabel:page.t("工程配置"); parentPage:"engineering"; pageTitle:page.t("输入迁移") }
    SectionCard {
        Layout.fillWidth:true
        title:page.t("修改一个逻辑输入")
        glyph:"settings"
        Text {
            Layout.fillWidth:true; textFormat:Text.PlainText; color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            text:(page.project.name || "—")+"  ·  "+(page.project.projectId || "—")+"  ·  "+page.t("仅本机离线工程，不连接设备。原版完整保留。")
        }
        Text {
            objectName:"migrationActiveVersion"; Layout.fillWidth:true; color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            visible:page.revision!==""
            text:page.t(page.revision.endsWith("-before")?"迁移前版本":"迁移后版本")
                 +" · "+page.revision.slice(0,8)
                 +(page.service?.exactInputMigrationVersion ? "" : " · "+page.t("当前另有已应用修改"))
        }
        NoticeBanner {
            Layout.fillWidth:true; visible:page.inputs.length===0; kind:"info"
            text:page.t("请先在流程设计页添加输入并应用图形流程。")
        }
        GridLayout {
            id:fields
            Layout.fillWidth:true
            visible:page.inputs.length>0
            columns:width<460?1:3
            columnSpacing:12
            rowSpacing:8
            ColumnLayout {
                Layout.fillWidth:true; Layout.preferredWidth:200; Layout.minimumWidth:100
                Text { text:page.t("原逻辑输入"); color:WorkbenchStyle.ink }
                WorkbenchComboBox {
                    id:choice; objectName:"migrationInput"
                    Layout.fillWidth:true
                    model:page.inputs.map(row=>row.id+" · "+row.physical)
                    onActivated:page.preset(true)
                    Accessible.name:page.t("原逻辑输入")
                }
            }
            ColumnLayout {
                Layout.fillWidth:true; Layout.preferredWidth:180; Layout.minimumWidth:100
                Text { text:page.t("新逻辑名称"); color:WorkbenchStyle.ink }
                FluTextBox {
                    id:nextId; objectName:"migrationNextId"
                    Layout.fillWidth:true; maximumLength:48
                    onTextChanged:page.resetOutcome()
                    Accessible.name:page.t("新逻辑名称")
                }
            }
            ColumnLayout {
                Layout.fillWidth:true; Layout.preferredWidth:140; Layout.minimumWidth:90
                Text { text:page.t("新虚拟通道"); color:WorkbenchStyle.ink }
                FluTextBox {
                    id:nextChannel; objectName:"migrationNextChannel"
                    Layout.fillWidth:true; maximumLength:16
                    onTextChanged:page.resetOutcome()
                    Accessible.name:page.t("新虚拟通道")
                }
            }
        }
        Text {
            Layout.fillWidth:true; visible:!!page.selected; color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            text:page.selected?.kind==="digital" ? page.t("数字输入：DI1–DI32 或 CAN.D1–CAN.D16。可只改名称，或只换通道。")
                 : page.t("模拟输入：AI1–AI32 或 CAN.A1–CAN.A16。可只改名称，或只换通道。")
        }
        WorkbenchButton {
            objectName:"migrationPreview"; primary:!page.migration; disabled:!page.selected
            text:page.t("预览影响"); onClicked:page.inspect()
        }
    }
    SectionCard {
        id:result
        objectName:"migrationResult"
        Layout.fillWidth:true
        visible:page.notice!=="" || !!page.migration
        title:page.t("核对影响")
        glyph:"check"
        NoticeBanner { objectName:"migrationNotice"; Layout.fillWidth:true
            visible:page.notice!==""; kind:page.warning?"warning":"info"; text:page.notice }
        Text { objectName:"migrationIdentity"; Layout.fillWidth:true; visible:!!page.migration
            textFormat:Text.PlainText; color:WorkbenchStyle.ink; wrapMode:Text.WrapAnywhere; font.weight:Font.DemiBold
            text:page.migration ? ((page.selected?.id || "")+" · "+(page.selected?.physical || "")
                +"  →  "+nextId.text.trim()+" · "+nextChannel.text.trim()) : "" }
        Text { objectName:"migrationDigests"; Layout.fillWidth:true; visible:!!page.migration
            textFormat:Text.PlainText; color:WorkbenchStyle.muted; wrapMode:Text.Wrap
            text:page.migration ? (page.t("工程版本")+" "+page.migration.fromProjectSha256.slice(0,12)
                +" → "+page.migration.scope.projectSha256.slice(0,12)+"  ·  "
                +page.migration.scenarioCount+" "+page.t("个已保存工况")) : "" }
        Text {
            objectName:"migrationImpactCounts"; Layout.fillWidth:true; visible:!!page.migration; wrapMode:Text.Wrap
            textFormat:Text.PlainText; color:WorkbenchStyle.ink
            text:page.migration?page.counts(page.migration.impacts):""
        }
        Text {
            Layout.fillWidth:true; visible:!!page.migration; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.t("以下项目引用此输入。输出、持续时间、报文参数和阈值不改；旧结果留在原版。")
        }
        Text { Layout.fillWidth:true; visible:!!page.migration && page.migration.impacts.length===0
            color:WorkbenchStyle.muted; text:page.t("未发现引用此输入的条件、日志、总线或工况。") }
        Repeater {
            model:page.migration?.impacts || []
            delegate: Text {
                required property var modelData
                Layout.fillWidth:true
                textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere; color:WorkbenchStyle.ink
                text:page.t(page.kinds[modelData.kind] || modelData.kind)+"  ·  "+modelData.name
                    +(modelData.count>1?"  ×"+modelData.count:"")
            }
        }
        Flow { Layout.fillWidth:true; spacing:8; visible:!!page.migration
            WorkbenchButton { objectName:"migrationConfirm"; primary:true; text:page.t("保存迁移版本并切换"); onClicked:page.commit() }
            WorkbenchButton { objectName:"migrationCancel"; text:page.t("取消迁移")
                onClicked:{page.discardPreview();page.warning=false;page.notice=page.t("已取消，未改动工程或工况");showResult.restart()} }
        }
    }
    SectionCard {
        Layout.fillWidth:true
        title:page.t("本机最近 24 次迁移")
        glyph:"folder"
        Text { Layout.fillWidth:true; wrapMode:Text.Wrap; color:WorkbenchStyle.muted
            text:page.history.length>0 ? page.t("可打开任一迁移前后版本；不覆盖原始文件。外发请用工程交接。")
                : page.t("还没有迁移存档。完成迁移后，可在这里重新打开原版或新版。") }
        Repeater {
            model:page.history
            delegate: ColumnLayout {
                id:entry
                required property var modelData
                Layout.fillWidth:true; spacing:6
                Rectangle { Layout.fillWidth:true; height:1; color:WorkbenchStyle.line }
                Text { Layout.fillWidth:true; color:WorkbenchStyle.ink; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    text:entry.modelData.name+" · "+entry.modelData.fromId+" ("+entry.modelData.fromPhysical+") → "
                        +entry.modelData.toId+" ("+entry.modelData.toPhysical+")" }
                Text { Layout.fillWidth:true; color:WorkbenchStyle.muted; textFormat:Text.PlainText; wrapMode:Text.WrapAnywhere
                    text:entry.modelData.beforeSha256.slice(0,12)+" → "+entry.modelData.afterSha256.slice(0,12)
                         +" · "+entry.modelData.utc }
                Flow { Layout.fillWidth:true; spacing:8
                    WorkbenchButton { objectName:"migrationOpenBefore"; text:page.t("打开迁移前")
                        onClicked:page.reopen(entry.modelData.token,true) }
                    WorkbenchButton { objectName:"migrationOpenAfter"; text:page.t("打开迁移后")
                        onClicked:page.reopen(entry.modelData.token,false) }
                }
            }
        }
    }
}
