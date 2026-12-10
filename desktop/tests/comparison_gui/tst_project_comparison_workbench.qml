// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: test
    name: "HandoffComparison"
    when: windowShown
    width:1120
    height:740
    Component { id:main; Main {} }
    Component { id:clickWitness; SignalSpy { signalName:"clicked" } }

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

    function click(p,name) {
        const b=control(p,name)
        const spy=createTemporaryObject(clickWitness,p,{target:b})
        verify(spy.valid,name+" emits the actual clicked signal")
        let last=-1000
        let stable=0
        p.reveal(b)
        for(let i=0;i<16 && stable<2;++i) {
            wait(45)
            const y=b.mapToItem(p,0,0).y
            if(y<8 || y+b.height>p.height-8) {
                stable=0
                p.reveal(b)
            } else {
                stable=Math.abs(y-last)<=1?stable+1:0
            }
            last=y
        }
        verify(stable>=2,name+" must be in the settled visible viewport")
        mouseClick(b)
        tryCompare(spy,"count",1,2000,name+" must receive the real pointer click")
    }
    function test_author() {
        const svc=SettingsTestFactory.createCleanHandoffService("author")
        const win=createTemporaryObject(main,test,{service:svc});login(win,"author")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config");let config=loader.item
        control(config,"offlineProjectId").text="air-monitor-review"
        control(config,"offlineProjectName").text="气流确认台"
        control(config,"applyOfflineProfile").clicked();verify(!config.bad,config.messageKey)
        svc.navigateTo("graph-designer");const graph=loader.item
        control(graph,"graphBlank").clicked()
        graphLine(graph,"inputs","digital","cleaningAck","DI6",1000,"","","")
        graphLine(graph,"outputs","pulse-limit","indicator","DO3",250,"","","")
        graphLine(graph,"nodes","eq","checked","",1,"cleaningAck","","")
        graphLine(graph,"actions","alarm","remind","",null,"checked","","CONFIRMED")
        graphLine(graph,"actions","pulse","mark","",200,"checked","indicator","")
        control(graph,"graphApply").clicked();verify(!graph.invalid,graph.notice)
        svc.navigateTo("scenario-book");let scenarios=loader.item
        caseHeader(scenarios,"清理确认流程")
        addSample(scenarios,400,1);addExpect(scenarios,0,0,400,400);addExpect(scenarios,2,0,1,0)
        control(scenarios,"scenarioSave").clicked();verify(!scenarios.dirty,scenarios.notice)
        svc.navigateTo("project-handoff");let handoff=loader.item
        verify(handoff.outgoing.ok,handoff.outgoing.error)
        const dialog=control(handoff,"handoffSaveDialog")
        dialog.selectedFile=SettingsTestFactory.evidenceFile("left.fshandoff")
        dialog.accepted();verify(!handoff.exportError,handoff.exportStatus)

        svc.navigateTo("config");config=loader.item
        choose(control(config,"canBitrate"),500000)
        control(config,"applyOfflineProfile").clicked();verify(!config.bad,config.messageKey)
        svc.navigateTo("scenario-book");scenarios=loader.item
        tryCompare(scenarios,"needsBinding",true)
        control(scenarios,"scenarioEndMs").value=700
        control(scenarios,"scenarioApplyCase").clicked()
        control(scenarios,"scenarioSave").clicked();verify(!scenarios.dirty,scenarios.notice)
        svc.navigateTo("project-handoff");handoff=loader.item
        verify(handoff.outgoing.ok,handoff.outgoing.error)
        const right=control(handoff,"handoffSaveDialog")
        right.selectedFile=SettingsTestFactory.evidenceFile("right.fshandoff")
        right.accepted();verify(!handoff.exportError,handoff.exportStatus)
        compare(svc.virtualBench.connected,false)
    }

    function test_reader() {
        const svc=SettingsTestFactory.createCleanHandoffService("reader")
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"reader")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config")
        control(loader.item,"offlineProjectName").text="比较时别动这份草稿"
        const active=JSON.stringify(svc.activeOfflineProject), digest=svc.activeProjectDigest
        const beforeBook=JSON.stringify(svc.loadScenarioBook()), connected=JSON.stringify(svc.virtualBench)
        svc.navigateTo("project-review");const p=loader.item
        compare(p.objectName,"projectReviewPage")
        const pending=JSON.stringify(svc.uiDraft("project"))
        verify(pending.includes("比较时别动这份草稿"))
        const left=SettingsTestFactory.evidenceFile("left.fshandoff"), right=SettingsTestFactory.evidenceFile("right.fshandoff")
        const copy=SettingsTestFactory.evidenceFile("replacement-copy.fshandoff")
        verify(SettingsTestFactory.replaceReviewFixture("right.fshandoff"))
        function chooseFile(which,url) {
            // Accept the same file dialog used by the button; Qt offscreen has no system picker.
            p.chosenSide=which
            const dialog=control(p,"projectReviewDialog")
            dialog.selectedFile=url;dialog.accepted()
        }
        chooseFile(0,left);chooseFile(1,copy)
        compare(p.review.sources[0].status,"verified")
        compare(p.review.sources[1].projectName,p.review.sources[0].projectName)
        verify(p.review.sources[0].sha256!==p.review.sources[1].sha256)
        win.width=720;win.height=500;svc.setTheme("dark");wait(3370)
        click(p,"projectReviewCompare")
        verify(p.review.compared);verify(p.review.sameId)
        compare(p.review.changeCount,2)
        const rightCell=control(p,"projectReviewRightValue")
        compare(rightCell.text,"500000")
        const result=control(p,"projectReviewOutcome")
        wait(150)
        const inWindow=(o)=>{const v=o.mapToItem(win.contentItem,0,0);return v.y>=45 && v.y+o.height<win.height}
        verify(inWindow(result),"outcome must automatically be in view at 720×500")
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/compare-dark.png")
        const selector=control(p,"projectReviewGroup")
        selector.currentIndex=6;selector.activated(6)
        compare(p.filtered.length,1);compare(p.filtered[0].area,"cases")
        compare(p.filtered[0].fields[0].right,"700 ms")
        svc.setTheme("light");wait(160)
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/group-light.png")

        // A legitimate same-format replacement did not become the selected snapshot.
        verify(SettingsTestFactory.replaceReviewFixture("left.fshandoff"))
        tryVerify(()=>p.review.sources[1].status==="stale",3300)
        compare(p.review.compared,false)
        compare(p.filtered.length,0)
        compare(control(p,"projectReviewCompare").disabled,true)
        tryVerify(()=>inWindow(result))
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/stale-light.png")
        chooseFile(1,copy)
        click(p,"projectReviewCompare");verify(p.review.compared)
        compare(p.review.changeCount,0)
        verify(control(p,"projectReviewSameBytes").text.includes("字节完全相同"))
        verify(SettingsTestFactory.replaceReviewFixture(""))
        tryVerify(()=>p.review.sources[1].status==="stale",3300)
        chooseFile(1,copy);compare(p.review.sources[1].status,"rejected")
        p.chosenSide=1;control(p,"projectReviewDialog").rejected()
        compare(p.review.sources[1].status,"cancelled")
        compare(p.review.compared,false)

        chooseFile(0,right);chooseFile(1,left)
        compare(p.review.sources[0].status,"verified")
        compare(p.review.sources[1].status,"verified")
        verify(p.review.sources[0].sha256!==p.review.sources[1].sha256)
        click(p,"projectReviewCompare")
        tryVerify(()=>p.review.compared,2000,"comparison must run for both verified snapshots")
        compare(p.review.changeCount,2)
        compare(control(p,"projectReviewLeftValue").text,"500000")
        compare(control(p,"projectReviewRightValue").text,"250000")
        compare(JSON.stringify(svc.activeOfflineProject),active)
        compare(svc.activeProjectDigest,digest)
        compare(JSON.stringify(svc.loadScenarioBook()),beforeBook)
        compare(JSON.stringify(svc.uiDraft("project")),pending)
        compare(JSON.stringify(svc.virtualBench),connected)
        svc.navigateTo("config")
        compare(control(loader.item,"offlineProjectName").text,"比较时别动这份草稿")
        svc.navigateTo("project-review")
        compare(loader.item.review.sources[0].status,"empty")
    }
}
