// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: test
    name: "PortableHandoff"
    when: windowShown
    width:1120
    height:740
    Component { id:main; Main {} }

    function control(o, name) { const x=findChild(o,name); verify(x!==null,name); return x }
    function choose(x, value) { const i=x.model.indexOf(value); verify(i>=0,"Missing "+value); x.currentIndex=i }
    function login(win,side) {
        const svc=win.service
        svc.navigateTo("login")
        control(win.contentItem,"loginAccountInput").text="debug"
        control(win.contentItem,"loginPasswordInput").text="lince"
        control(win.contentItem,"loginSubmitButton").clicked()
        tryCompare(svc,"signedIn",true)
        if(!svc.licensed){
            const req=SettingsTestFactory.evidenceFile(side+"-lic-request.json"), lic=SettingsTestFactory.evidenceFile(side+"-license.json")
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
        const svc=SettingsTestFactory.createCleanHandoffService("author")
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"author")
        const loader=control(win.contentItem,"pageLoader")
        function handoff(){svc.navigateTo("project-handoff");tryCompare(loader.item,"objectName","projectHandoffPage");return loader.item}

        svc.navigateTo("config");let form=loader.item
        control(form,"offlineProjectId").text="portable-airlock"
        control(form,"offlineProjectName").text="风门验收台"
        let page=handoff()
        tryVerify(()=>!page.outgoing.ok&&page.outgoing.error.includes("工程参数"))
        svc.navigateTo("config");form=loader.item
        compare(control(form,"offlineProjectName").text,"风门验收台")
        control(form,"applyOfflineProfile").clicked()
        // Uncommitted mapping fields are not equivalent to the last saved rows.
        control(form,"bindingAddress").text="0x456"
        page=handoff()
        tryVerify(()=>!page.outgoing.ok&&page.outgoing.error.includes("工程参数"))
        svc.navigateTo("config");form=loader.item
        compare(control(form,"bindingAddress").text,"0x456")
        control(form,"bindingDiscard").clicked()

        svc.navigateTo("graph-designer");let g=loader.item
        control(g,"graphId").text="unfinished"
        page=handoff()
        tryVerify(()=>!page.outgoing.ok&&page.outgoing.error.includes("流程图"))
        svc.navigateTo("graph-designer");g=loader.item
        compare(control(g,"graphId").text,"unfinished")
        control(g,"graphDiscardRow").clicked()
        control(g,"graphBlank").clicked()
        graphLine(g,"inputs","digital","doorCheck","DI1",1000,"","","")
        graphLine(g,"outputs","pulse-limit","lamp","DO5",300,"","","")
        graphLine(g,"nodes","eq","switchSeen","",1,"doorCheck","","")
        graphLine(g,"actions","alarm","doorReply","",null,"switchSeen","","DOOR_OK")
        graphLine(g,"actions","pulse","showLight","",200,"switchSeen","lamp","")
        page=handoff()
        tryVerify(()=>!page.outgoing.ok&&page.outgoing.error.includes("流程图"))
        svc.navigateTo("graph-designer");g=loader.item;control(g,"graphApply").clicked();verify(!g.invalid,g.notice)

        page=handoff()
        tryVerify(()=>page.outgoing.ok,1200,page.outgoing.error);compare(page.outgoing.scenarioCount,0)
        const emptyUrl=SettingsTestFactory.evidenceFile("without-cases.fshandoff")
        verify(page.saveFile(emptyUrl))
        const without=SettingsTestFactory.readJsonFile(emptyUrl.toString())
        compare(without.scenarios.cases.length,0);verify(without.scenarios.reports===undefined)

        svc.navigateTo("scenario-book");let s=loader.item
        caseHeader(s,"风门正常到位")
        addSample(s,400,1);addExpect(s,0,0,400,400);addExpect(s,2,0,1,0)
        page=handoff()
        tryVerify(()=>!page.outgoing.ok&&page.outgoing.error.includes("验收工况"))
        svc.navigateTo("scenario-book");s=loader.item
        compare(s.scenario.name,"风门正常到位")
        caseHeader(s,"过早确认应失败")
        addSample(s,400,1);addExpect(s,0,0,0,399)
        control(s,"scenarioRunAll").clicked()
        compare(s.summary.pass,1);compare(s.summary.fail,1)
        control(s,"scenarioSave").clicked();verify(!s.dirty,s.notice)

        const image=svc.activeProjectDigest
        page=handoff()
        tryVerify(()=>page.outgoing.ok,1200,page.outgoing.error);compare(page.outgoing.scenarioCount,2)
        const bundle=SettingsTestFactory.evidenceFile("author.fshandoff")
        const dialog=control(page,"handoffSaveDialog")
        dialog.selectedFile=bundle;dialog.accepted()
        const written=SettingsTestFactory.readJsonFile(bundle.toString())
        compare(written.format,"firesystem.project-handoff");compare(written.project.projectId,"portable-airlock")
        compare(written.scenarios.cases.length,2);verify(written.scenarios.reports===undefined)
        compare(svc.activeProjectDigest,image);compare(svc.virtualBench.connected,false)
    }

    function test_copy() {
        const svc=SettingsTestFactory.createCleanHandoffService("copier")
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"copier")
        win.width=720;win.height=500
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config")
        const configuration=loader.item
        control(configuration,"offlineProjectId").text="unapplied-draft"
        control(configuration,"offlineProjectName").text="No accidental overwrite"
        svc.navigateTo("project-handoff")
        const page=loader.item
        const original=svc.activeOfflineProject
        const draft=svc.uiDraft("project")
        verify(draft.dirty)
        control(page,"handoffGoToCopy").clicked()
        const copy=control(page,"handoffCopyPane")
        const originalFile=SettingsTestFactory.evidenceFile("author.fshandoff")
        const copied=SettingsTestFactory.evidenceFile("copy.fshandoff")
        const emptyFile=SettingsTestFactory.evidenceFile("without-cases.fshandoff")
        const source=SettingsTestFactory.readJsonFile(originalFile.toString())

        verify(copy.checkCopySource(originalFile))
        tryVerify(() => {
            const line=control(copy,"handoffCopySourceSummary")
            const y=line.mapToItem(win.contentItem,0,0).y
            return y>=50&&y<win.height-line.height
        })
        compare(copy.source.scenarioCount,2)
        compare(copy.source.fileSha256.length,64)
        control(copy,"handoffCopyNewId").text="unapplied-draft"
        control(copy,"handoffCopyNewName").text="副本风门"
        verify(!copy.checkCopyTarget(originalFile))
        verify(copy.checkCopyTarget(copied))
        control(copy,"handoffCopyConfirm").clicked()\n        tryCompare(copy,"busy",false)
        verify(copy.rejected)
        verify(copy.status.includes("草稿"))
        control(copy,"handoffCopyCancel").clicked()
        verify(copy.source===null)
        verify(copy.status.includes("已取消"))
        verify(copy.checkCopySource(originalFile))
        control(copy,"handoffCopyNewId").text="separate-airlock"
        control(copy,"handoffCopyNewName").text="独立风门验收"
        verify(copy.checkCopyTarget(copied))
        control(copy,"handoffCopyConfirm").clicked()\n        tryCompare(copy,"busy",false)
        verify(!copy.rejected,copy.status)
        verify(copy.savedPath.endsWith("copy.fshandoff"))
        compare(svc.activeOfflineProject.projectId,original.projectId)
        compare(svc.uiDraft("project").values,draft.values)
        compare(SettingsTestFactory.readJsonFile(originalFile.toString()),source)
        compare(svc.virtualBench.connected,false)
        const result=SettingsTestFactory.readJsonFile(copied.toString())
        compare(result.project.projectId,"separate-airlock")
        compare(result.project.name,"独立风门验收")
        compare(result.scenarios.projectId,"separate-airlock")
        compare(result.scenarios.cases,source.scenarios.cases)
        verify(result.scenarios.reports===undefined)
        verify(copy.checkCopySource(emptyFile));compare(copy.source.scenarioCount,0)
        control(copy,"handoffCopyCancel").clicked()
        svc.navigateTo("config")
        compare(control(loader.item,"offlineProjectName").text,"No accidental overwrite")
    }

    function test_copy_reader() {
        const svc=SettingsTestFactory.createCleanHandoffService("copyReader")
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"copyReader")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("project-handoff")
        const page=loader.item
        verify(page.checkFile(SettingsTestFactory.evidenceFile("copy.fshandoff")))
        verify(page.inspected.canImport)
        control(page,"handoffImport").clicked();verify(!page.inboundError,page.inboundStatus)
        compare(svc.activeOfflineProject.projectId,"separate-airlock")
        svc.navigateTo("scenario-book")
        const scenarios=loader.item
        compare(scenarios.list.length,2)
        compare(scenarios.summary.pending,2)
        control(scenarios,"scenarioRunAll").clicked()
        compare(scenarios.summary.pass,1);compare(scenarios.summary.fail,1)
        compare(scenarios.report.checks[0].timeMs,400)
        compare(svc.virtualBench.connected,false)
    }

    function test_reader() {
        const svc=SettingsTestFactory.createCleanHandoffService("reader")
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"reader")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("scenario-book");compare(loader.item.list.length,0)
        svc.navigateTo("project-handoff");const page=loader.item
        const orig=svc.activeProjectDigest, bundle=SettingsTestFactory.evidenceFile("author.fshandoff")
        const dialog=control(page,"handoffCheckDialog")
        dialog.selectedFile=bundle;dialog.accepted()
        verify(page.inspected.canImport,page.inboundStatus)
        compare(page.inspected.projectName,"风门验收台");compare(page.inspected.scenarioCount,2)
        compare(svc.activeProjectDigest,orig)
        control(page,"handoffCancel").clicked()
        verify(page.inspected===null);compare(svc.activeProjectDigest,orig)
        dialog.selectedFile=bundle;dialog.accepted()
        verify(page.inspected.canImport,page.inboundStatus)
        const small = SettingsTestFactory.evidenceDir()
        if(small) {
            wait(3300)
            for(const dim of [[1280,780,"light"],[720,500,"dark"]]){
                svc.setTheme(dim[2]);win.width=dim[0];win.height=dim[1];wait(100)
                const bounds=control(page,"handoffIncoming").mapToItem(win.contentItem,0,0)
                verify(bounds.y>52&&bounds.y<win.height)
                grabImage(win.contentItem).save(small+"/handoff-"+dim[2]+".png")
            }
        }
        control(page,"handoffImport").clicked();verify(!page.inboundError,page.inboundStatus)
        compare(svc.activeOfflineProject.projectId,"portable-airlock")
        compare(svc.virtualBench.connected,false)
        svc.navigateTo("scenario-book");const scenarios=loader.item
        compare(scenarios.list.length,2);compare(scenarios.summary.pending,2)
        compare(Object.keys(scenarios.book.reports).length,0)
        control(scenarios,"scenarioRunAll").clicked()
        compare(scenarios.summary.pass,1);compare(scenarios.summary.fail,1)
        compare(scenarios.report.checks[0].timeMs,400)
        control(scenarios,"scenarioSave").clicked();verify(!scenarios.dirty,scenarios.notice)
        svc.navigateTo("project-handoff")
        const reopened=loader.item
        verify(reopened.checkFile(bundle));verify(reopened.inspected.sameStored)
        control(reopened,"handoffImport").clicked();verify(!reopened.inboundError,reopened.inboundStatus)
        verify(reopened.checkFile(SettingsTestFactory.evidenceFile("without-cases.fshandoff")))
        verify(!reopened.inspected.canImport);verify(control(reopened,"handoffImport").disabled)

        // Old standalone JSON remains readable; re-export of the original
        // project through the old entry point is still the same snapshot.
        svc.navigateTo("config");const form=loader.item
        const classic=SettingsTestFactory.evidenceFile("reader-classic-project.json")
        verify(svc.exportOfflineProject(classic,form.readForm()).ok)
        verify(form.readFile(classic))
        compare(svc.activeOfflineProject.projectId,"portable-airlock")
    }
}
