// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: test
    name: "ScenarioWorkbench"
    when: windowShown
    width:1120
    height:740
    Component { id:main; Main {} }

    function control(o, name) { const x=findChild(o,name); verify(x!==null,name); return x }
    function choose(x, value) { const i=x.model.indexOf(value); verify(i>=0,"Missing "+value); x.currentIndex=i }
    function login(win) {
        const svc=win.service
        svc.navigateTo("login")
        control(win.contentItem,"loginAccountInput").text="debug"
        control(win.contentItem,"loginPasswordInput").text="lince"
        control(win.contentItem,"loginSubmitButton").clicked()
        tryCompare(svc,"signedIn",true)
        if(!svc.licensed){
            const req=SettingsTestFactory.evidenceFile("lic-request.json"), lic=SettingsTestFactory.evidenceFile("license.json")
            verify(svc.exportLicenseRequestToFile(req));verify(svc.importLicenseRequestForIssue(req))
            verify(svc.exportIssuedLicenseToFile(lic,"years",1,""));verify(svc.importLicenseFromFile(lic))
        }
        tryCompare(svc,"unlocked",true)
    }
    function graphLine(p, category, mode, id, physical, n, a, b, code) {
        choose(control(p,"graphCategory"),category); choose(control(p,"graphOperation"),mode)
        control(p,"graphId").text=id
        if (physical) control(p,"graphPhysical").text=physical
        if (n!==null) control(p,"graphNumber").value=n
        if (a) choose(control(p,"graphArg1"),a)
        if (b) choose(control(p,"graphArg2"),b)
        if (code) control(p,"graphAnnotation").text=code
        control(p,"graphAdd").clicked(); verify(!p.invalid, p.notice)
    }
    function caseHeader(p, name) {
        control(p,"scenarioAdd").clicked()
        control(p,"scenarioName").text=name
        control(p,"scenarioEndMs").value=600
        compare(control(p,"scenarioRunOne").enabled,false)
        control(p,"scenarioApplyCase").clicked()
    }
    function addSample(p, at, value) {
        control(p,"scenarioTabs").currentIndex=0
        control(p,"scenarioInput").currentIndex=0
        control(p,"scenarioSampleAt").value=at
        control(p,"scenarioSampleValue").value=value
        control(p,"scenarioPutSample").clicked()
    }
    function addExpect(p, kind, subjectIndex, l, r) {
        control(p,"scenarioTabs").currentIndex=1
        const type=control(p,"scenarioExpectationKind")
        type.currentIndex=kind; type.activated(kind)
        control(p,"scenarioExpectationSubject").currentIndex=subjectIndex
        if(kind===2) control(p,"scenarioOutputState").currentIndex=l
        else {control(p,"scenarioFromMs").value=l; control(p,"scenarioToMs").value=r}
        control(p,"scenarioPutExpectation").clicked()
    }

    function test_author() {
        const svc=SettingsTestFactory.createPersistentScenarioService()
        const win=createTemporaryObject(main,test,{service:svc}); login(win)
        const loader=control(win.contentItem,"pageLoader")

        svc.navigateTo("config"); let p=loader.item
        control(p,"offlineProjectId").text="3-isolated-greenhouse"; control(p,"offlineProjectName").text="温室风门巡检"
        control(p,"applyOfflineProfile").clicked(); compare(svc.activeOfflineProject.projectId,"3-isolated-greenhouse")
        svc.navigateTo("graph-designer"); p=loader.item; control(p,"graphBlank").clicked()
        graphLine(p,"inputs","digital","damper","DI2",1000,"","","")
        graphLine(p,"outputs","pulse-limit","indicator","DO7",300,"","","")
        graphLine(p,"nodes","eq","limitSeen","",1,"damper","","")
        graphLine(p,"actions","alarm","ready","",null,"limitSeen","","READY")
        graphLine(p,"actions","pulse","lampOn","",200,"limitSeen","indicator","")
        control(p,"graphApply").clicked(); verify(!p.invalid,p.notice)
        svc.navigateTo("config")
        verify(svc.exportOfflineProject(SettingsTestFactory.evidenceFile("greenhouse.json"),loader.item.readForm()).ok)
        const baseDigest=svc.activeProjectDigest

        svc.navigateTo("scenario-book"); p=loader.item
        tryCompare(p,"objectName","scenarioBookPage")
        compare(p.list.length,0)
        caseHeader(p,"触点到位")
        // A pending edit must not be runnable and must survive ordinary navigation.
        const at=control(p,"scenarioSampleAt")
        at.value=400
        compare(control(p,"scenarioRunOne").enabled,false)
        svc.navigateTo("config"); svc.navigateTo("scenario-book"); p=loader.item
        compare(control(p,"scenarioSampleAt").value,400)
        compare(control(p,"scenarioRunOne").enabled,false)
        control(p,"scenarioSampleValue").value=5
        control(p,"scenarioPutSample").clicked()
        verify(control(p,"scenarioSampleError").visible)
        addSample(p,400,1)
        addExpect(p,0,0,400,400)
        addExpect(p,1,0,0,399)
        addExpect(p,2,0,1,0)
        control(p,"scenarioRunOne").clicked()
        compare(p.report.status,"pass")
        compare(p.report.checks[0].timeMs,400)
        compare(p.report.checks[2].timeMs,600)
        compare(svc.activeProjectDigest,baseDigest)

        const bookBeforeInspect=JSON.stringify(p.book)
        control(p,"scenarioOpenScan").clicked()
        compare(control(p,"scenarioTabs").currentIndex,3)
        const scanPane=control(p,"scenarioScanPane")
        const hint=control(p,"scenarioScanStatus")
        control(p,"scenarioScanLast").clicked()
        compare(scanPane.scan.timeMs,600)
        compare(scanPane.scan.events.length,1)
        compare(scanPane.scan.events[0].event,"PULSE_FINISHED")
        control(p,"scenarioScanPrevious").clicked()
        compare(scanPane.scan.timeMs,500)
        compare(scanPane.scan.events.length,0)
        control(p,"scenarioScanPrevious").clicked()
        compare(scanPane.scan.timeMs,400)
        compare(scanPane.scan.events.length,2)
        compare(scanPane.scan.conditions[0].state,"true")
        compare(scanPane.scan.outputs[0].on,true)
        compare(control(p,"scenarioScanScope").visible,true)
        const field=control(p,"scenarioScanTime")
        field.text="401"; field.textEdited()
        verify(scanPane.scan===null)
        control(p,"scenarioScanInspect").clicked()
        verify(!scanPane.scan.ok)
        verify(hint.text.includes("对齐"))
        verify(!control(p,"scenarioScanScope").visible)
        control(p,"scenarioScanFirst").clicked()
        compare(scanPane.scan.timeMs,0)
        compare(scanPane.scan.inputs[0].quality,"never")
        compare(scanPane.scan.conditions[0].state,"unknown")
        compare(JSON.stringify(p.book),bookBeforeInspect)
        compare(svc.activeProjectDigest,baseDigest)
        compare(svc.virtualBench.connected,false)
        control(p,"scenarioName").text="待应用测试"
        verify(!control(p,"scenarioScanInspect").enabled)
        verify(scanPane.scan===null)
        control(p,"scenarioCancelCase").clicked()

        caseHeader(p,"提前一拍应失败")
        addSample(p,400,1)
        addExpect(p,0,0,0,399)
        control(p,"scenarioRunAll").clicked()
        compare(p.scenario.name,"提前一拍应失败")
        compare(p.report.status,"fail")
        compare(p.report.first,0)
        compare(p.report.checks[0].timeMs,400)
        verify(control(p,"scenarioFirstDifference").text.includes("400 ms"))
        compare(p.summary.pass,1); compare(p.summary.fail,1)

        compare(svc.activeProjectDigest,baseDigest)
        compare(svc.virtualBench.connected,false)
        if (SettingsTestFactory.evidenceDir()) {
            wait(3350)
            for (const dim of [[1280,780,"light"],[720,500,"light"],[720,500,"dark"]]) {
                svc.setTheme(dim[2]); win.width=dim[0]; win.height=dim[1]; waitForRendering(win.contentItem)
                // Put the action back in view beforehand; never scroll to the result on the test's behalf.
                p.reveal(control(p,"scenarioContextLabel"))
                const top=control(p,"scenarioSummary")
                tryVerify(()=>top.mapToItem(win.contentItem,0,0).y>0 && top.mapToItem(win.contentItem,0,0).y<win.height)
                control(p,"scenarioRunAll").clicked()
                const verdict=control(p,"scenarioVerdict"), first=control(p,"scenarioFirstDifference")
                tryVerify(()=>{
                    const v=verdict.mapToItem(win.contentItem,0,0).y, f=first.mapToItem(win.contentItem,0,0).y
                    return v>52 && f+first.height<win.height
                },1200,"Batch verdict and first difference should scroll into view at "+dim[0]+"×"+dim[1])
                compare(verdict.text,"失败")
                verify(first.text.includes("400 ms"))
                grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/casebook-result-"+dim[2]+"-"+dim[0]+".png")
            }
        }
        control(p,"scenarioSave").clicked(); verify(!p.dirty,p.notice)
    }

    function test_scanInspection() {
        const svc=SettingsTestFactory.createService()
        const win=createTemporaryObject(main,test,{service:svc}); login(win)
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config")
        let p=loader.item
        control(p,"offlineProjectId").text="3-distinct-scan"
        control(p,"offlineProjectName").text="风道逐拍验证"
        control(p,"applyOfflineProfile").clicked()
        const graph={format:"firesystem.scan-graph",version:1,scanMs:100,
            inputs:[{id:"sensor",physical:"DI2",kind:"digital",ttlMs:1000},
                {id:"trip",physical:"DI4",kind:"digital",ttlMs:1000}],
            outputs:[{id:"indicator",physical:"DO7",maxPulseMs:200}],
            flags:[{id:"remembered",initial:false}],
            nodes:[{id:"on",op:"eq",input:"sensor",value:1},{id:"tripOn",op:"eq",input:"trip",value:1}],
            actions:[{id:"pulse",op:"pulse",when:"on",output:"indicator",ms:200},
                {id:"logBeforeConflict",op:"log",when:"tripOn",code:"USER.NOT_COMMITTED"},
                {id:"set",op:"set",when:"tripOn",flag:"remembered"},
                {id:"clear",op:"clear",when:"tripOn",flag:"remembered"}]}
        for(let i=1;i<=8;++i)graph.actions.push({id:"edge"+i,op:"log",when:"on",code:"USER.EDGE"+i,capture:"sensor"})
        const applied=svc.applyProjectDomain("graph",graph)
        verify(applied.ok, applied.error)
        const projectDigest=svc.activeProjectDigest
        svc.navigateTo("scenario-book"); p=loader.item
        tryCompare(p,"objectName","scenarioBookPage")

        caseHeader(p,"顺序查看")
        addSample(p,100,1)
        const winBefore={w:win.width,h:win.height}
        win.width=720; win.height=500; waitForRendering(win.contentItem)
        svc.setTheme("dark")
        const tabs=control(p,"scenarioTabs"), scanTab=control(p,"scenarioScanTab")
        p.reveal(tabs)
        mouseClick(scanTab)
        tryCompare(tabs, "currentIndex", 3)
        const pane=control(p,"scenarioScanPane")
        const viewport=(item)=>{
            const y=item.mapToItem(win.contentItem,0,0).y
            return y>=50 && y+item.height<=win.height
        }
        const first=control(p,"scenarioScanFirst"), next=control(p,"scenarioScanNext")
        const status=control(p,"scenarioScanStatus"), timeField=control(p,"scenarioScanTime")
        p.reveal(control(p,"scenarioScanTimeControls"))
        tryVerify(()=>viewport(first))
        mouseClick(first)
        tryCompare(pane.scan,"timeMs",0)
        for(const t of [100,200]){
            tryVerify(()=>viewport(next) && viewport(status) && viewport(timeField),1200,
                      "After an inspection the next/previous controls and status remain visible")
            mouseClick(next)
            tryCompare(pane.scan,"timeMs",t)
        }
        compare(pane.scan.outputs[0].on,true)
        compare(pane.scan.events.length,0)
        const rendered=grabImage(win.contentItem)
        verify(rendered.width>0)
        if(SettingsTestFactory.evidenceDir())rendered.save(SettingsTestFactory.evidenceDir()+"/scan-steps-dark.png")
        win.width=winBefore.w; win.height=winBefore.h; svc.setTheme("light")

        caseHeader(p,"到期与冲突同拍")
        addSample(p,0,1)
        control(p,"scenarioInput").currentIndex=1
        control(p,"scenarioSampleAt").value=200
        control(p,"scenarioSampleValue").value=1
        control(p,"scenarioPutSample").clicked()
        compare(p.scenario.samples.length,2)
        tabs.currentIndex=3
        const setTime=t=>{timeField.text=String(t);timeField.textEdited();control(p,"scenarioScanInspect").clicked()}
        setTime(200)
        verify(pane.scan.ok)
        compare(pane.scan.status,"rejected")
        compare(pane.scan.conditions.length,0)
        compare(pane.scan.events.length,1)
        compare(pane.scan.events[0].event,"PULSE_FINISHED")
        verify(!pane.scan.outputs[0].on)
        verify(status.text.includes("新动作未提交"))
        setTime(300)
        verify(!pane.scan.ok)
        compare(pane.scan.stopMs,200)
        verify(pane.scan.events===undefined)
        verify(status.text.includes("200 ms"))

        caseHeader(p,"晚拍事件不靠日志前缀")
        control(p,"scenarioEndMs").value=8000
        control(p,"scenarioApplyCase").clicked()
        for(let t=0;t<8000;t+=100)addSample(p,t,(t/100)%2===0?1:0)
        compare(p.scenario.samples.length,80)
        addExpect(p,2,0,1,0)
        control(p,"scenarioRunOne").clicked()
        compare(p.report.status,"unknown")
        verify(p.report.omittedRecords>0)
        const report=JSON.stringify(p.report)
        const book=JSON.stringify(p.book)
        control(p,"scenarioOpenScan").clicked()
        setTime(7800)
        verify(pane.scan.ok)
        const captured=pane.scan.events.filter(e=>e.event==="USER.EDGE1")
        compare(captured.length,1)
        compare(captured[0].fields.input,"sensor")
        compare(captured[0].fields.value,1)
        compare(JSON.stringify(p.book),book)
        compare(JSON.stringify(p.report),report)
        compare(svc.activeProjectDigest,projectDigest)
        verify(!svc.virtualBench.connected)
    }

    function test_reader() {
        const svc=SettingsTestFactory.createPersistentScenarioService()
        const win=createTemporaryObject(main,test,{service:svc});login(win)
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config");verify(loader.item.readFile(SettingsTestFactory.evidenceFile("greenhouse.json")))
        const unchanged=svc.activeProjectDigest
        svc.navigateTo("scenario-book");let p=loader.item
        compare(p.list.length,2);compare(p.summary.pending,2)
        compare(p.report.status,"pass");compare(p.fresh,false)
        control(p,"scenarioRunOne").clicked();compare(p.report.status,"pass");verify(p.fresh)
        const expected=p.report.caseSha256
        control(p,"scenarioRunAll").clicked();compare(p.report.status,"fail")
        compare(p.summary.pass,1);compare(p.summary.fail,1);compare(svc.activeProjectDigest,unchanged)
        // Change the actual graph via normal editing while keeping the project ID.
        svc.navigateTo("graph-designer");let graph=loader.item
        control(graph,"graphScan").value=101
        control(graph,"graphScan").valueModified()
        svc.navigateTo("scenario-book");p=loader.item
        verify(control(p,"scenarioDraftWarning").visible)
        compare(control(p,"scenarioRunAll").enabled,false)
        compare(p.summary.pending,2); compare(p.fresh,false)
        svc.navigateTo("graph-designer");graph=loader.item; control(graph,"graphApply").clicked()
        svc.navigateTo("scenario-book");p=loader.item
        compare(p.summary.pending,2)
        control(p,"scenarioRunAll").clicked()
        compare(p.report.status,"unknown")
        compare(p.summary.unknown,2)
        compare(p.book.reports["case-1"].caseSha256,expected)
        // Open another project; the greenhouse's cases and results must not follow it.
        svc.navigateTo("config");let form=loader.item
        control(form,"offlineProjectId").text="isolated-other"
        control(form,"applyOfflineProfile").clicked()
        svc.navigateTo("scenario-book");p=loader.item
        compare(p.list.length,0); compare(svc.virtualBench.connected,false)
    }
}
