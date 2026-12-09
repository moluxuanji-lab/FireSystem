// qmllint disable unqualified
import QtQuick
import QtTest
import FluentUI
import FireSystem.UI

TestCase {
    id: root
    name: "SettingsUI"
    when: windowShown
    width: 1120
    height: 740

    Component {
        id: mainComp
        Main {}
    }

    function activateLicenseViaUi(win) {
        // Sign in as debug ("lince")
        win.service.navigateTo("login")
        waitForRendering(win.contentItem)
        const accInput = findChild(win.contentItem, "loginAccountInput")
        const pwdInput = findChild(win.contentItem, "loginPasswordInput")
        const submitBtn = findChild(win.contentItem, "loginSubmitButton")
        verify(accInput !== null)
        verify(pwdInput !== null)
        verify(submitBtn !== null)
        accInput.text = "debug"
        pwdInput.text = "lince"
        submitBtn.clicked()
        tryCompare(win.service, "signedIn", true)

        // Export license request, issue it, and import it
        const reqUrl = SettingsTestFactory.newTempFileUrl("ui-lic-req.json")
        const licUrl = SettingsTestFactory.newTempFileUrl("ui-lic.json")
        verify(win.service.exportLicenseRequestToFile(reqUrl))
        verify(win.service.importLicenseRequestForIssue(reqUrl))
        verify(win.service.exportIssuedLicenseToFile(licUrl, "years", 1, ""))
        verify(win.service.importLicenseFromFile(licUrl))
        tryCompare(win.service, "unlocked", true)
    }

    function test_provider_selector_runs_real_clients_against_local_fixtures(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc})
        activateLicenseViaUi(win)
        const loader=findChild(win.contentItem,"pageLoader")
        svc.navigateTo("terminal");let page=loader.item
        const pick=findChild(page,"maintenanceProvider");pick.currentIndex=1;pick.activated(1)
        compare(svc.maintenanceTools.route,"lab");compare(svc.virtualBench.connected,false)
        findChild(page,"benchTerminalSend").clicked();verify(!page.rejected,page.latest)
        compare(svc.maintenanceTools.identity.value,"00112233aabbccdd");verify(findChild(page,"registeredChipId").text.includes("不是真实芯片"))
        if(SettingsTestFactory.evidenceDir()){wait(1600);grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/isolated-terminal.png")}
        svc.navigateTo("upgrade");page=loader.item;findChild(page,"benchProgram").clicked()
        verify(!page.rejected,page.latest);compare(svc.maintenanceTools.last.readbackSha256.length,64)
        svc.navigateTo("protocol");page=loader.item;findChild(page,"benchCanList").clicked();verify(!page.rejected,page.latest)
        findChild(page,"benchCanOpen").clicked();verify(svc.maintenanceTools.canOpen)
        findChild(page,"benchCan").clicked();verify(!page.rejected,page.latest);findChild(page,"benchCanRead").clicked()
        verify(!page.rejected,page.latest);compare(svc.maintenanceTools.last.id,0x122);compare(svc.maintenanceTools.last.payload,"fe02")
        if(SettingsTestFactory.evidenceDir()){wait(1600);grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/isolated-can.png")}
        const selector=findChild(page,"maintenanceProvider");selector.currentIndex=2;selector.activated(2)
        compare(svc.maintenanceTools.route,"registered");verify(!svc.maintenanceTools.canOpen)
        if(!svc.maintenanceTools.zlgAvailable){verify(findChild(page,"benchCanList").disabled);verify(findChild(page,"maintenanceProviderBoundary").text.includes("未连接设备"))}
    }
    function test_ack_paths_are_visible_and_reconcile_without_submit(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc});activateLicenseViaUi(win)
        win.width=720;win.height=500;svc.navigateTo("monitor");let page=findChild(win.contentItem,"pageLoader").item
        const start=findChild(page,"benchConnect"),install=findChild(page,"benchInstall"),mode=findChild(page,"benchOutcome"),label=findChild(page,"benchInstallOutcome")
        for(const test of [[6,"已接收","accepted-unverified"],[7,"提交结果未知","unknown"]]){
            if(!page.online)start.clicked();mode.currentIndex=test[0];install.clicked()
            verify(page.rejected);verify(install.disabled);compare(svc.virtualBench.installState,test[2]);verify(label.visible&&label.text.includes(test[1]))
            const xy=label.mapToItem(win.contentItem,0,0);verify(xy.y>=0&&xy.y<win.height,"status outside current viewport: "+xy.y)
            if(SettingsTestFactory.evidenceDir()){wait(1600);const data=grabImage(win.contentItem);data.save(SettingsTestFactory.evidenceDir()+"/install-"+test[2]+"-720x500.png")}
            start.clicked();compare(svc.virtualBench.installState,"verified");verify(!svc.virtualBench.pendingReadback)
        }
    }
    function test_gui_provisions_and_restores_two_distinct_frozen_baselines(){
        for(const pair of [["widetemp-sim","two-zone-sim"],["two-zone-sim","widetemp-sim"]]){
            const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc});activateLicenseViaUi(win)
            svc.navigateTo("monitor");const page=findChild(win.contentItem,"pageLoader").item
            const start=findChild(page,"benchConnect"),install=findChild(page,"benchInstall")
            const p=findChild(page,"benchProvisionDefaults"),approval=findChild(page,"benchProvisionDefaultsConfirm")
            const b=findChild(page,"benchDefaults"), d=findChild(page,"benchDefaultsConfirm")
            function select(id){const template=svc.readSimulationTemplate(id);verify(template.ok);verify(svc.activateOfflineProject(template.project).ok)}
            compare(svc.virtualBench.factoryProjectId,"");verify(!b.visible)
            select(pair[0]);const expected=svc.activeProjectDigest, factoryId=svc.activeOfflineProject.projectId
            p.clicked();verify(approval.visible);approval.reject();compare(svc.virtualBench.factoryProjectId,"")
            p.clicked();approval.accept();verify(!page.rejected,page.latest);compare(svc.virtualBench.factoryProjectId,factoryId)
            select(pair[1]);const activeId=svc.activeOfflineProject.projectId;verify(factoryId!==activeId);start.clicked();install.clicked();verify(!page.rejected,page.latest)
            const prior=svc.virtualBench.targetDigest;verify(prior!==expected)
            b.clicked();verify(d.visible);d.reject();compare(svc.virtualBench.targetDigest,prior)
            b.clicked();d.accept();verify(!page.rejected,page.latest)
            compare(svc.virtualBench.installState,"verified");compare(svc.virtualBench.targetProject,factoryId)
            compare(svc.virtualBench.targetDigest,expected);compare(svc.activeOfflineProject.projectId,activeId)
            start.clicked();start.clicked();compare(svc.virtualBench.targetDigest,expected)
            if(SettingsTestFactory.evidenceDir()){
                wait(1500);grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/factory-restored-"+pair[0]+".png")
            }
        }
    }
    function test_factory_confirm_theme_size_and_audit_write_failure(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc});activateLicenseViaUi(win)
        svc.navigateTo("monitor");const page=findChild(win.contentItem,"pageLoader").item
        const provision=findChild(page,"benchProvisionDefaults"), p=findChild(page,"benchProvisionDefaultsConfirm")
        const restore=findChild(page,"benchDefaults"), d=findChild(page,"benchDefaultsConfirm")
        const start=findChild(page,"benchConnect"),install=findChild(page,"benchInstall")
        const dimensions=[[720,500,"small"],[1280,780,"wide"]]
        function luminance(color){
            function convert(x){return x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4)}
            return 0.2126*convert(color.r)+0.7152*convert(color.g)+0.0722*convert(color.b)
        }
        function contrast(a,b){
            const l=luminance(a), r=luminance(b)
            return (Math.max(l,r)+0.05)/(Math.min(l,r)+0.05)
        }
        function visual(dialog, theme, dim, action, firstText, caption){
            tryCompare(dialog,"opened",true)
            verify(Math.abs(dialog.x+(dialog.width-dialog.parent.width)/2)<2)
            verify(Math.abs(dialog.y+(dialog.height-dialog.parent.height)/2)<2)
            verify(dialog.width<win.width && dialog.height<win.height)
            verify(contrast(dialog.contentItem.color,dialog.background.color)>4.5)
            verify(contrast(dialog.header.color,dialog.background.color)>4.5)
            compare(findChild(dialog,"benchFactoryDialogCommit").text,action)
            compare(findChild(dialog,"benchFactoryDialogCancel").text,"取消")
            verify(dialog.contentItem.text.includes(firstText))
            if(SettingsTestFactory.evidenceDir()){
                wait(1600);grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/factory-dialog-"+caption+"-"+theme+"-"+dim[2]+".png")
            }
            findChild(dialog,"benchFactoryDialogCancel").clicked();tryCompare(dialog,"opened",false)
        }
        const template=svc.readSimulationTemplate("widetemp-sim");verify(template.ok);verify(svc.activateOfflineProject(template.project).ok)
        const label=svc.activeOfflineProject.name, factoryHash=svc.activeProjectDigest
        for(const theme of ["dark","light"]){
            svc.setTheme(theme);tryCompare(FluTheme,"dark",theme==="dark")
            for(const dim of dimensions){win.width=dim[0];win.height=dim[1];provision.clicked();visual(p,theme,dim,"登记厂配",factoryHash,"provision")}
        }
        provision.clicked();findChild(p,"benchFactoryDialogCommit").clicked();verify(!page.rejected,page.latest)
        const alternate=svc.readSimulationTemplate("two-zone-sim");verify(alternate.ok);verify(svc.activateOfflineProject(alternate.project).ok)
        start.clicked();install.clicked();const current=svc.virtualBench.targetDigest;verify(current!==factoryHash)
        for(const theme of ["dark","light"]){
            svc.setTheme(theme);tryCompare(FluTheme,"dark",theme==="dark")
            for(const dim of dimensions){win.width=dim[0];win.height=dim[1];restore.clicked();visual(d,theme,dim,"恢复配置",label,"restore")}
        }
        compare(svc.virtualBench.targetDigest,current)
        verify(SettingsTestFactory.blockAuditFile(svc))
        restore.clicked();findChild(d,"benchFactoryDialogCommit").clicked();verify(!page.rejected,page.latest)
        compare(svc.virtualBench.targetDigest,factoryHash);compare(svc.virtualBench.installState,"verified")
        verify(page.latest.includes("已恢复")&&page.latest.includes("审计未保存"),page.latest)
        const warn=findChild(page,"benchAuditWarning");verify(warn.visible&&warn.text.includes("审计未保存"))
    }
    function test_two_separate_simulation_audits(){
        const svc=SettingsTestFactory.createService()
        const win=createTemporaryObject(mainComp,root,{service:svc})
        activateLicenseViaUi(win)
        verify(svc.virtualAction("start",{}).ok)
        verify(svc.virtualAction("install",{}).ok)
        const first=svc.savedSimulationJournal(false)
        verify(first.ok);compare(first.records.length,2)
        svc.signOut();verify(!svc.savedSimulationJournal(false).ok)
        activateLicenseViaUi(win)
        verify(svc.virtualAction("start",{}).ok)
        const old=svc.savedSimulationJournal(true), current=svc.savedSimulationJournal(false)
        verify(old.ok);compare(old.records,first.records)
        compare(current.records.length,1);compare(current.records[0].event,"start")
        svc.navigateTo("logs");const page=findChild(win.contentItem,"pageLoader").item
        findChild(page,"openPreviousAudit").clicked();compare(page.records,first.records)
    }

    function test_locked_vs_unlocked_gating() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, { service: svc })
        verify(win !== null)
        waitForRendering(win.contentItem)

        // Locked initially: templates card is hidden in Settings hub
        svc.navigateTo("settings")
        waitForRendering(win.contentItem)
        const navAccounts = findChild(win.contentItem, "navCardAccounts")
        const navTemplates = findChild(win.contentItem, "navCardTemplates")
        const transferCard = findChild(win.contentItem, "settingsTransferCard")
        verify(navAccounts !== null && navAccounts.visible)
        verify(navTemplates !== null && !navTemplates.visible)
        verify(transferCard !== null && !transferCard.visible)

        // Gated navigation redirects back to settings-license
        svc.navigateTo("settings-templates")
        compare(svc.currentPage, "settings-license")

        // Activate license as debug -> unlocked
        activateLicenseViaUi(win)

        // Verify header FluDropDownButton displays account id + localized role and has 3 menu items (not 4)
        const profileDropdown = findChild(win.contentItem, "headerProfileDropdown")
        verify(profileDropdown !== null && profileDropdown.visible)
        verify(profileDropdown.text.indexOf("debug") !== -1)
        verify(profileDropdown.text.indexOf("调试员") !== -1)
        compare(profileDropdown.contentData.length, 3)
        let foundMenu = null
        for (let r = 0; r < profileDropdown.resources.length; ++r) {
            const res = profileDropdown.resources[r]
            if (res && res.count !== undefined) {
                foundMenu = res
                break
            }
        }
        verify(foundMenu !== null)
        compare(foundMenu.count, 3)

        svc.setLanguage("en")
        tryCompare(profileDropdown, "text", "debug · Debugger")
        svc.setLanguage("zh-CN")
        tryCompare(profileDropdown, "text", "debug · 调试员")

        svc.navigateTo("settings")
        waitForRendering(win.contentItem)
        const navTemplatesUnlocked = findChild(win.contentItem, "navCardTemplates")
        const transferCardUnlocked = findChild(win.contentItem, "settingsTransferCard")
        verify(navTemplatesUnlocked !== null && navTemplatesUnlocked.visible)
        verify(transferCardUnlocked !== null && transferCardUnlocked.visible)

        // Trust catalog & About table columnSource stability across language switch
        svc.navigateTo("settings-about")
        waitForRendering(win.contentItem)
        const compatTable = findChild(win.contentItem, "compatTable")
        verify(compatTable !== null)
        const initialColumns = compatTable.columnSource
        compare(initialColumns.length, 3)
        svc.setLanguage("en")
        waitForRendering(win.contentItem)
        compare(compatTable.columnSource, initialColumns)
        svc.setLanguage("zh-CN")
        waitForRendering(win.contentItem)
        compare(compatTable.columnSource, initialColumns)
        const trustCard = findChild(win.contentItem, "trustCatalogCard")
        const trustBtn = findChild(win.contentItem, "trustDetailBtn")
        const trustBanner = findChild(win.contentItem, "trustDetailBanner")
        verify(trustCard !== null && trustCard.visible)
        verify(trustBanner !== null && !trustBanner.visible)
        trustBtn.clicked()
        tryCompare(trustBanner, "visible", true)

        // Clear license via UI button & confirm
        svc.navigateTo("settings-license")
        waitForRendering(win.contentItem)
        const clearBtn = findChild(win.contentItem, "clearLicenseBtn")
        verify(clearBtn !== null && clearBtn.visible && !clearBtn.disabled)
        clearBtn.clicked()
        const confirmClearBtn = findChild(win.contentItem, "confirmClearLicenseBtn")
        verify(confirmClearBtn !== null)
        confirmClearBtn.clicked()
        tryCompare(svc, "licensed", false)
        tryCompare(svc, "unlocked", false)
    }

    function test_edit_save_switch_import_projects_without_rebuilding() {
        const svc=SettingsTestFactory.createService()
        const win=createTemporaryObject(mainComp,root,{service:svc})
        verify(win !== null); verify(!svc.importOfflineProject("file:///missing").ok)
        activateLicenseViaUi(win)
        svc.navigateTo("config")
        const loader=findChild(win.contentItem,"pageLoader")
        tryCompare(loader.item,"objectName","projectProfilePage")
        const p=loader.item
        compare(findChild(p,"offlineProjectId").text,"demo-a")
        findChild(p,"offlineProjectId").text="variant-b"
        findChild(p,"offlineProjectName").text="Fixture B"
        findChild(p,"ethernetMode").currentIndex=1
        findChild(p,"staticIp").text="192.168.10.2"
        findChild(p,"staticMask").text="255.255.255.0"
        findChild(p,"staticGateway").text="192.168.10.1"
        findChild(p,"canAllowIds").text="S:123, X:1ABCDE"
        verify(p.applyForm())
        compare(svc.activeOfflineProject.can.allow[1].id,0x1ABCDE)
        const file=SettingsTestFactory.newTempFileUrl("project-b.json")
        verify(svc.exportOfflineProject(file,p.readForm()).ok)
        findChild(p,"staticMask").text="255.0.255.0"
        verify(!p.applyForm());compare(svc.activeOfflineProject.ethernet.mask,"255.255.255.0")
        verify(p.readFile(file));compare(findChild(p,"staticMask").text,"255.255.255.0")
        svc.navigateTo("workflow")
        const w=loader.item
        findChild(w,"workflowChannel").currentIndex=1
        findChild(w,"workflowThreshold").value=85
        findChild(w,"applyWorkflowDraft").clicked()
        tryCompare(loader.item,"objectName","projectProfilePage")
        compare(svc.activeOfflineProject.workflow.channel,"T2")
        compare(svc.activeOfflineProject.workflow.thresholdC,85)
        verify(loader.item.readFile(file))
        svc.navigateTo("workflow")
        compare(findChild(loader.item,"workflowChannel").currentText,"T1")
        compare(findChild(loader.item,"workflowThreshold").value,80)
        svc.signOut()
        compare(svc.activeOfflineProject.projectId,undefined)
        verify(!svc.exportOfflineProject(file,{}).ok)
    }

    function test_workflow_to_offline_log_viewer() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, {service: svc})
        verify(win !== null)
        verify(!svc.simulateWorkflow({}, []).ok)
        activateLicenseViaUi(win)
        svc.navigateTo("workflow")
        const loader = findChild(win.contentItem, "pageLoader")
        tryCompare(loader.item, "objectName", "workflowPreviewPage")
        const page = loader.item
        const run = findChild(page, "runWorkflowPreview")
        const mapping = findChild(page, "workflowChannel")
        const custom = findChild(page, "workflowLogCode")
        run.clicked()
        compare(page.snapshot.records.map(r => r.event).join(","),
                "PREVIEW_STARTED,INPUT_SAMPLED,ALARM_LEVEL1,USER.TEMP_HIGH,INPUT_SAMPLED")
        mapping.currentIndex = 1
        compare(page.snapshot, null)
        run.clicked()
        compare(page.snapshot.records.length, 3)
        findChild(page, "workflowSample2").value = 80
        custom.text = ""
        run.clicked()
        compare(page.snapshot.records.map(r => r.event).join(","),
                "PREVIEW_STARTED,INPUT_SAMPLED,INPUT_SAMPLED,ALARM_LEVEL1")
        const file = SettingsTestFactory.newTempFileUrl("preview.simlog.json")
        verify(svc.exportWorkflowJournal(file, page.draft(),
                    [{timeMs:0, channel:"T1",valueC:80},{timeMs:0, channel:"T2",valueC:80}]).ok)
        svc.navigateTo("logs")
        tryCompare(loader.item, "objectName", "simulationLogsPage")
        loader.item.openJournal(file, false)
        compare(loader.item.origin, "preview.simlog.json")
        compare(loader.item.records.length, 4)
        const alarm = loader.item.records[3]
        compare(alarm.event, "ALARM_LEVEL1")
        compare(alarm.fields.channel, "T2")
        compare(alarm.fields.valueC, 80)
    }

    function test_offline_simulation_journal() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, {service: svc})
        verify(win !== null)
        svc.navigateTo("logs")
        tryCompare(svc, "currentPage", "settings-license")
        verify(!svc.exampleSimulationJournal().ok)
        activateLicenseViaUi(win)
        svc.navigateTo("logs")
        tryCompare(svc, "currentPage", "logs")
        const loader = findChild(win.contentItem, "pageLoader")
        tryCompare(loader.item, "objectName", "simulationLogsPage")
        const page = loader.item
        compare(page.loaded, false)
        compare(page.records.length, 0)
        findChild(page, "openLogExample").clicked()
        tryCompare(page, "loaded", true)
        compare(page.records.length, 5)
        compare(page.origin, "sample.simlog.json")
        const filter = findChild(page, "logLevelFilter")
        filter.currentIndex = 3
        compare(page.filtered.length, 1)
        compare(page.visibleRows[0].event, "FRAME_REJECTED")
        page.openJournal("file:///does-not-exist.simlog.json", false)
        verify(page.errorKey !== "")
        compare(page.filtered.length, 1)
        compare(page.visibleRows[0].event, "FRAME_REJECTED")
        verify(!svc.openSimulationJournal("https://example.invalid/log.json").ok)
        page.openJournal(SettingsTestFactory.newSimulationJournalFile(), false)
        compare(page.errorKey, "")
        compare(page.origin, "offline.simlog.json")
        compare(page.records.length, 13)
        compare(page.visibleRows.length, 12)
        findChild(page, "logNext").clicked()
        compare(page.pageNumber, 1)
        compare(page.visibleRows[0].timeMs, 12)
        compare(page.visibleRows[0].detail, "<b>raw</b>")
        findChild(page, "logPrev").clicked()
        compare(page.pageNumber, 0)
        filter.currentIndex = 2
        compare(page.filtered.length, 0)
        svc.setLanguage("en")
        compare(filter.displayText, "Warning")
        svc.setTheme("dark")
        svc.navigateTo("settings")
        svc.navigateTo("logs")
        tryCompare(loader.item, "objectName", "simulationLogsPage")
        compare(loader.item.loaded, false)
    }

    function test_workbench_navigation_and_placeholders() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, { service: svc })
        verify(win !== null)
        waitForRendering(win.contentItem)
        const rail = findChild(win.contentItem, "mainNavView")
        const settings = findChild(rail, "nav-settings")
        mouseClick(settings)
        tryCompare(svc, "currentPage", "settings")
        mouseClick(findChild(win.contentItem, "navCardGeneral"))
        tryCompare(svc, "currentPage", "settings-general")
        verify(settings.selected)
        verify(findChild(rail, "nav-monitor") === null)

        mouseClick(findChild(rail, "nav-help"))
        tryCompare(svc, "currentPage", "help")
        const loader = findChild(win.contentItem, "pageLoader")
        compare(loader.item.objectName, "placeholderPage")
        verify(!settings.selected)
        svc.navigateTo("monitor")
        tryCompare(svc, "currentPage", "settings-license")

        activateLicenseViaUi(win)
        waitForRendering(win.contentItem)
        const monitor = findChild(rail, "nav-monitor")
        verify(monitor && monitor.visible)
        mouseClick(monitor)
        tryCompare(svc, "currentPage", "monitor")
        compare(loader.item.objectName, "virtualWorkbenchPage")
        verify(monitor.selected)
        mouseClick(settings)
        tryCompare(svc, "currentPage", "settings")
        verify(findChild(loader.item, "navCardTemplates").visible)

        win.width = 720
        tryCompare(rail, "visible", false)
        waitForRendering(win.contentItem)
        mouseClick(findChild(win.contentItem, "toggleNavigationButton"))
        tryCompare(rail, "visible", true)
        waitForRendering(rail)
        mouseClick(findChild(rail, "nav-help"))
        tryCompare(svc, "currentPage", "help")
        tryCompare(rail, "visible", false)
    }

    function test_live_6_language_and_3_theme_switching() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, { service: svc })
        verify(win !== null)
        svc.navigateTo("settings-general")
        waitForRendering(win.contentItem)

        const langCombo = findChild(win.contentItem, "languageCombo")
        const themeCombo = findChild(win.contentItem, "themeCombo")
        verify(langCombo !== null)
        verify(themeCombo !== null)

        // Switch through all 6 languages live
        const expectedTitles = {
            "zh-CN": "FireSystem · 设置",
            "en": "FireSystem · Settings",
            "ru": "FireSystem · Настройки",
            "de": "FireSystem · Einstellungen",
            "fr": "FireSystem · Paramètres",
            "es": "FireSystem · Configuración"
        }
        const langs = ["zh-CN", "en", "ru", "de", "fr", "es"]
        for (let i = 0; i < langs.length; ++i) {
            svc.setLanguage(langs[i])
            tryCompare(win, "title", expectedTitles[langs[i]])
        }

        // Switch themes
        svc.setTheme("dark")
        tryCompare(FluTheme, "darkMode", FluThemeType.Dark)
        svc.setTheme("light")
        tryCompare(FluTheme, "darkMode", FluThemeType.Light)
        svc.setTheme("system")
        tryCompare(FluTheme, "darkMode", FluThemeType.System)

        // Interactive combo selection followed by programmatic updates must keep currentIndex in sync
        themeCombo.currentIndex = 2
        themeCombo.activated(2)
        compare(svc.theme, "dark")
        compare(themeCombo.currentIndex, 2)
        svc.setTheme("light")
        tryCompare(themeCombo, "currentIndex", 1)

        langCombo.currentIndex = 1 // "en"
        langCombo.activated(1)
        compare(svc.lang, "en")
        compare(langCombo.currentIndex, 1)
        svc.setLanguage("de") // index 3
        tryCompare(langCombo, "currentIndex", 3)

        // Switching language while theme is "dark" preserves themeCombo.currentIndex
        svc.setTheme("dark")
        tryCompare(themeCombo, "currentIndex", 2)
        svc.setLanguage("zh-CN")
        tryCompare(themeCombo, "currentIndex", 2)
    }

    function test_accounts_crud_and_templates_review() {
        const svc = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainComp, root, { service: svc })
        verify(win !== null)
        activateLicenseViaUi(win)

        // Navigate to Accounts and create an operator via UI form
        svc.navigateTo("settings-accounts")
        waitForRendering(win.contentItem)
        const addBtn = findChild(win.contentItem, "addAccountBtn")
        verify(addBtn !== null)
        addBtn.clicked()

        const idInput = findChild(win.contentItem, "editAccountIdInput")
        const roleCombo = findChild(win.contentItem, "editAccountRoleCombo")
        const pwdInput = findChild(win.contentItem, "editAccountPasswordInput")
        const saveBtn = findChild(win.contentItem, "saveAccountBtn")
        verify(idInput !== null && roleCombo !== null && pwdInput !== null && saveBtn !== null)

        // Interact with roleCombo (select admin, then back to operator via programmatic form reset)
        roleCombo.currentIndex = 1
        roleCombo.activated(1)
        compare(roleCombo.currentIndex, 1)
        addBtn.clicked()
        tryCompare(roleCombo, "currentIndex", 0)

        idInput.text = "ui_op1"
        pwdInput.text = "opsecret"
        saveBtn.clicked()

        tryCompare(svc.accountsModel, "length", 3)

        // Search filter
        const searchBox = findChild(win.contentItem, "accountSearchBox")
        verify(searchBox !== null)
        searchBox.text = "ui_op1"
        tryCompare(svc.accountsModel, "length", 1)
        searchBox.text = ""
        tryCompare(svc.accountsModel, "length", 3)

        // Templates review
        svc.navigateTo("settings-templates")
        waitForRendering(win.contentItem)
        const reviewBtn = findChild(win.contentItem, "recordReviewBtn")
        verify(reviewBtn !== null && !reviewBtn.disabled)
        reviewBtn.clicked()
        tryCompare(svc, "templateReviewStatus", "已复核")
        tryCompare(reviewBtn, "disabled", true)
    }
    function test_isolated_maintenance_tools_and_receipts(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc})
        activateLicenseViaUi(win);const loader=findChild(win.contentItem,"pageLoader")
        function button(name){const b=findChild(loader.item,name);verify(b!==null,name);verify(!b.disabled,name);b.clicked()}
        svc.navigateTo("monitor");button("benchConnect");verify(svc.virtualBench.connected)
        // Load a catalog-created project rather than assuming a user has authored one already.
        svc.navigateTo("config");findChild(loader.item,"applyTemplate").clicked()
        svc.navigateTo("monitor");button("benchInstall");verify(!!svc.virtualBench.targetProject);button("benchStatus");verify(svc.virtualBench.status.rows.length>0)
        findChild(loader.item,"benchValue").value=80;button("benchSample");button("benchRun")
        verify(svc.virtualBench.status.rows.some(r=>r.logical && r.physical && r.known))
        const archive=SettingsTestFactory.newTempFileUrl("virtual.simlog.json")
        verify(svc.exportVirtualJournal(archive).ok);const saved=svc.openSimulationJournal(archive);verify(saved.ok);verify(saved.records.some(r=>r.event==="run"))
        svc.navigateTo("config");findChild(loader.item,"projectTemplate").currentIndex=1;findChild(loader.item,"applyTemplate").clicked()
        svc.navigateTo("monitor");verify(loader.item.mismatch);verify(!!svc.virtualBench.status.capturedUtc)
        button("benchInstall");verify(!loader.item.mismatch);verify(!svc.virtualBench.status.capturedUtc)
        svc.navigateTo("upgrade");button("benchProgram");const hash=svc.virtualBench.firmwareSha256;compare(hash.length,64)
        findChild(loader.item,"benchOutcome").currentIndex=2;button("benchProgram");verify(loader.item.rejected);compare(svc.virtualBench.firmwareSha256,hash)
        svc.navigateTo("protocol");compare(findChild(loader.item,"benchOutcome").currentIndex,0)
        button("benchCanList");button("benchCanOpen");button("benchCan");verify(!loader.item.rejected);button("benchSerial")
        svc.navigateTo("terminal");findChild(loader.item,"benchTerminalLine").text="id";button("benchTerminalSend");verify(loader.item.latest.indexOf("uid=unavailable")>=0)
        findChild(loader.item,"benchTerminalLine").text="unrecognized";button("benchTerminalSend");verify(loader.item.rejected)
        button("benchConnect");verify(!svc.virtualBench.connected)
    }
    function test_retains_draft_and_invalidates_replay() {
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc})
        activateLicenseViaUi(win);const loader=findChild(win.contentItem,"pageLoader")
        svc.navigateTo("config");findChild(loader.item,"applyTemplate").clicked();const original=svc.activeOfflineProject.name
        findChild(loader.item,"offlineProjectName").text="跨页未应用的名称"
        svc.navigateTo("graph-designer");const p=loader.item;findChild(p,"graphReplay").clicked();verify(p.result!==null)
        findChild(p,"graphAppend").clicked();verify(p.result===null);verify(p.notice.indexOf("重新回放")>=0)
        svc.navigateTo("config");compare(findChild(loader.item,"offlineProjectName").text,"跨页未应用的名称");compare(svc.activeOfflineProject.name,original)
        svc.navigateTo("graph-designer");const g=loader.item;const spin=findChild(g,"graphScan");spin.value=101;spin.valueModified()
        svc.navigateTo("config");findChild(loader.item,"applyOfflineProfile").clicked()
        svc.navigateTo("graph-designer");compare(loader.item.graph.scanMs,101)
        // The reverse path must not consume an unapplied project form either.
        svc.navigateTo("config");findChild(loader.item,"offlineProjectName").text="要保留的参数页草稿"
        svc.navigateTo("graph-designer");verify(loader.item.applyGraph());svc.navigateTo("config")
        compare(findChild(loader.item,"offlineProjectName").text,"要保留的参数页草稿")

    }
    function test_edit_four_independent_profile_fields(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc})
        activateLicenseViaUi(win);const loader=findChild(win.contentItem,"pageLoader")
        const base=svc.readSimulationTemplate("two-zone-sim").project,evidence=SettingsTestFactory.evidenceDir()
        const xyz=[
            ["threshold","nodes",0,"graphNumber",6,"value"],
            ["mapping","outputs",0,"graphPhysical","DO12","physical"],
            ["annotation","actions",2,"graphAnnotation","USER.ALTERED_CONTEXT","code"],
            ["condition","nodes",3,"graphOperation","or","op"]]
        for(const a of xyz){
            svc.navigateTo("config");verify(svc.activateOfflineProject(base).ok)
            svc.navigateTo("graph-designer");const page=loader.item;page.select(a[1],a[2])
            const c=findChild(page,a[3]);verify(c!==null)
            if(a[3]==="graphNumber")c.value=a[4]
            else if(a[3]==="graphOperation"){c.currentIndex=c.model.indexOf(a[4]);verify(c.currentIndex>=0)}
            else c.text=a[4]
            findChild(page,"graphUpdate").clicked();verify(page.applyGraph(),page.notice)
            const expected=JSON.parse(JSON.stringify(base));expected.workflow[a[1]][a[2]][a[5]]=a[4]
            compare(svc.activeOfflineProject,expected,"Only requested form field should change: "+a[0])
            const value=svc.activeOfflineProject
            if(evidence)verify(svc.exportOfflineProject("file://"+evidence+"/mutation-"+a[0]+".json",value).ok)
        }
    }
    function test_bus_mapping_gui_drives_virtual_rules(){
        const svc=SettingsTestFactory.createService(),win=createTemporaryObject(mainComp,root,{service:svc});activateLicenseViaUi(win)
        const loader=findChild(win.contentItem,"pageLoader");svc.navigateTo("config");const form=loader.item
        findChild(form,"projectTemplate").currentIndex=1;findChild(form,"applyTemplate").clicked()
        function binding(bus,address,offset,codec,input){
            findChild(form,"bindingBus").currentIndex=bus;findChild(form,"bindingAddress").text=String(address)
            findChild(form,"bindingOffset").value=offset
            for(const pair of [["bindingCodec",codec],["bindingInput",input]]){
                const box=findChild(form,pair[0]),i=box.model.indexOf(pair[1]);verify(i>=0);box.currentIndex=i
            }
            findChild(form,"bindingAdd").clicked()
        }
        binding(0,801,0,"u8","smokeA");binding(0,801,1,"bit0","cancel")
        binding(2,9,0,"i16le","heatA");binding(1,419386085,0,"bit0","zoneB")
        verify(form.applyForm(),form.messageKey);compare(svc.activeOfflineProject.rxMap.length,4)
        svc.navigateTo("workflow");const edit=loader.item
        const logIndex=edit.graph.actions.findIndex(a=>a.code==="USER.ZONE_A_CONTEXT")
        verify(logIndex>=0);edit.select("actions",logIndex);findChild(edit,"graphLogText").text="双区联合确认"
        const cap=findChild(edit,"graphLogCapture");cap.currentIndex=cap.model.indexOf("heatA");verify(cap.currentIndex>0)
        findChild(edit,"graphUpdate").clicked();verify(edit.applyGraph(),edit.notice)
        svc.navigateTo("config")
        if(SettingsTestFactory.evidenceDir())verify(svc.exportOfflineProject(SettingsTestFactory.evidenceFile("gui-bus-bound.json"),loader.item.readForm()).ok)
        svc.navigateTo("protocol");const q=loader.item
        findChild(q,"benchConnect").clicked();findChild(q,"benchInstall").clicked();verify(!q.rejected,q.latest)
        verify(q.run("can-open",{bitrate:500000}).ok)
        const incomplete=q.run("can",{id:801,bitrate:500000,payload:"05"});verify(!incomplete.ok)
        const both=q.run("can",{id:801,bitrate:500000,payload:"0500"});verify(both.ok);verify(both.lines.indexOf("MAPPED inputs=2")>=0)
        const serial=q.run("serial-frame",{baud:115200,bits:8,parity:0,stop:1,address:9,payload:"2D00"});verify(serial.ok);verify(serial.lines.indexOf("MAPPED inputs=1")>=0)
        const step=q.run("run",{scans:1});verify(step.ok);verify(step.lines.indexOf("ALARM code=ZONE.A.JOINT")>=0)
        verify(step.lines.indexOf("CUSTOM code=USER.ZONE_A_CONTEXT")>=0)
        // Variant W: SAME mapping UI; a synthetic CAN byte is the BMS sample,
        // an addressed serial bit-field supplies feedback. Not the W field protocol.
        svc.navigateTo("config"); const wf=loader.item
        findChild(wf,"projectTemplate").currentIndex=0;findChild(wf,"applyTemplate").clicked()
        function wb(source,id,offset,codec,logical) {
            findChild(wf,"bindingBus").currentIndex=source;findChild(wf,"bindingAddress").text=source===2?String(id):"0x"+id.toString(16);findChild(wf,"bindingOffset").value=offset
            for(const set of [["bindingCodec",codec],["bindingInput",logical]]){
                const c=findChild(wf,set[0]),i=c.model.indexOf(set[1]);verify(i>=0);c.currentIndex=i
            }
            findChild(wf,"bindingAdd").clicked()
        }
        wb(0,801,0,"u8","bms")
        const feedback=["lowA","lowB","actA","actB","faultA","faultB","borrow","manual"]
        for(let i=0;i<feedback.length;i++)wb(2,9,0,"bit"+i,feedback[i])
        verify(wf.applyForm(),wf.messageKey);compare(svc.activeOfflineProject.rxMap.length,9)
        if(SettingsTestFactory.evidenceDir())verify(svc.exportOfflineProject(SettingsTestFactory.evidenceFile("gui-w-bus-bound.json"),wf.readForm()).ok)
    }
    function test_build_two_graphs_from_empty_controls() {
        const svc=SettingsTestFactory.createService()
        const win=createTemporaryObject(mainComp,root,{service:svc});verify(win!==null)
        activateLicenseViaUi(win)
        const loader=findChild(win.contentItem,"pageLoader")
        function control(page,key){const x=findChild(page,key);verify(x!==null,key);return x}
        function setOption(control,val) {
            const i=control.model.indexOf(val);verify(i>=0,"missing option "+val+" in "+JSON.stringify(control.model))
            control.currentIndex=i
        }
        const catalog=svc.simulationTemplates();compare(catalog.length,2)
        let exports=[]
        for(const template of catalog){
            const expected=svc.readSimulationTemplate(template.id).project, g=expected.workflow
            svc.navigateTo("graph-designer");tryCompare(loader.item,"objectName","graphDesignerPage")
            const p=loader.item;control(p,"graphBlank").clicked()
            for(const cat of ["inputs","outputs","flags","nodes","actions"]){
                setOption(control(p,"graphCategory"),cat)
                for(const row of g[cat]){
                    const op=row.op||row.kind||(cat==="flags"?String(row.initial):"pulse-limit")
                    setOption(control(p,"graphOperation"),op)
                    control(p,"graphId").text=row.id
                    if(row.physical)control(p,"graphPhysical").text=row.physical
                    const num=row.ttlMs ?? row.maxPulseMs ?? row.ms ?? row.value
                    if(num!==undefined)control(p,"graphNumber").value=num
                    let a=row.when||row.a||row.input||row.ref,b=row.b||row.output||row.flag
                    if(a)setOption(control(p,"graphArg1"),a)
                    if(b)setOption(control(p,"graphArg2"),b)
                    if(row.code)control(p,"graphAnnotation").text=row.code
                    control(p,"graphAdd").clicked()
                    verify(!p.invalid,cat+" / "+row.id+" "+p.notice)
                }
            }
            verify(p.applyGraph(),p.notice)
            compare(svc.activeOfflineProject.workflow.nodes.length,g.nodes.length)
            compare(svc.activeOfflineProject.workflow.actions.length,g.actions.length)
            // Edit project identity, networking and serial settings using actual form controls.
            svc.navigateTo("config"); const form=loader.item
            control(form,"offlineProjectId").text=expected.projectId
            control(form,"offlineProjectName").text=expected.name
            control(form,"ethernetMode").currentIndex=expected.ethernet.mode==="dhcp"?0:1
            if(expected.ethernet.mode==="static"){
                control(form,"staticIp").text=expected.ethernet.address;control(form,"staticMask").text=expected.ethernet.mask;control(form,"staticGateway").text=expected.ethernet.gateway
            }
            setOption(control(form,"canBitrate"),expected.can.bitrate)
            control(form,"canAllowIds").text=expected.can.allow.map(f=>(f.extended?"X:":"S:")+f.id.toString(16)).join(",")
            setOption(control(form,"serialBaud"),expected.rs485.baud)
            verify(form.applyForm())
            const file=SettingsTestFactory.newTempFileUrl(template.id+".json")
            verify(svc.exportOfflineProject(file,form.readForm()).ok);exports.push(file)
            const archive=SettingsTestFactory.readJsonFile(file)
            // QtQuickTest recursively compares maps independent of JSON property order.
            compare(archive,expected,template.id+" differs from GUI-built profile")
            const evidence=SettingsTestFactory.evidenceDir()
            if(evidence){
                wait(3250) // allow the unrelated license toast to disappear before capturing evidence
                verify(svc.exportOfflineProject("file://"+evidence+"/"+template.id+".json",form.readForm()).ok)
                svc.navigateTo("graph-designer");const graphPage=loader.item;graphPage.select("nodes",Math.min(2,g.nodes.length-1))
                for(const dim of [[1280,780,"light"],[720,500,"dark"]]){
                    svc.setTheme(dim[2]);win.width=dim[0];win.height=dim[1];waitForRendering(win.contentItem);wait(60)
                    grabImage(win.contentItem).save(evidence+"/"+template.id+"-"+dim[0]+"x"+dim[1]+".png")
                }
                svc.setTheme("light");win.width=1120;win.height=740
            }
        }
        const reopened=SettingsTestFactory.createService(), win2=createTemporaryObject(mainComp,root,{service:reopened});activateLicenseViaUi(win2)
        const loader2=findChild(win2.contentItem,"pageLoader")
        for(const i of [0,1,0]){
            reopened.navigateTo("config");verify(loader2.item.readFile(exports[i]));compare(reopened.activeOfflineProject.projectId,svc.readSimulationTemplate(catalog[i].id).project.projectId)
            reopened.navigateTo("workflow");tryCompare(loader2.item,"objectName","graphDesignerPage")
            verify(loader2.item.graph.nodes.length>4)
        }
    }
}
