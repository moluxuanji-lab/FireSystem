// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: test
    name: "TypedInputMigration"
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
    function graphLine(p, category, mode, id, physical, n, a, b, code, capture) {
        choose(control(p,"graphCategory"),category); choose(control(p,"graphOperation"),mode)
        control(p,"graphId").text=id
        if (physical) control(p,"graphPhysical").text=physical
        if (n!==null) control(p,"graphNumber").value=n
        if (a) choose(control(p,"graphArg1"),a)
        if (b) choose(control(p,"graphArg2"),b)
        if (code) control(p,"graphAnnotation").text=code
        if(capture) {
            control(p,"graphLogText").text="Original deckProbe"
            choose(control(p,"graphLogCapture"),capture)
        }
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

    function click(p, name) {
        wait(125) // Let any preceding automatic result positioning finish.
        const button=control(p,name)
        p.reveal(button)
        wait(100)
        mouseClick(button)
    }
    function test_author() {
        const svc=SettingsTestFactory.createPersistentScenarioService()
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"author")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config");let form=loader.item
        control(form,"offlineProjectId").text="pump-test-migration"
        control(form,"offlineProjectName").text="水泵检验 · 本地样例"
        control(form,"applyOfflineProfile").clicked()
        svc.navigateTo("graph-designer");const g=loader.item
        control(g,"graphBlank").clicked()
        graphLine(g,"inputs","analog","deckProbe","AI3",900,"","","")
        graphLine(g,"outputs","pulse-limit","lamp","DO5",300,"","","")
        graphLine(g,"nodes","ge","heatAbove","",50,"deckProbe","","")
        graphLine(g,"nodes","valid","ready","",null,"deckProbe","","")
        graphLine(g,"nodes","and","both","",null,"heatAbove","ready","")
        graphLine(g,"actions","log","deckProbe","",null,"both","","USER.deckProbe","deckProbe")
        graphLine(g,"actions","pulse","setLamp","",200,"both","lamp","")
        control(g,"graphApply").clicked();verify(!g.invalid,g.notice)
        svc.navigateTo("config");form=loader.item
        control(form,"bindingAddress").text="0x123"
        control(form,"bindingOffset").value=2
        choose(control(form,"bindingInput"),"deckProbe")
        control(form,"bindingAdd").clicked()
        control(form,"applyBindingsHere").clicked();verify(!form.bad,form.messageKey)
        const source=SettingsTestFactory.evidenceFile("source-project.json")
        verify(svc.exportOfflineProject(source,svc.activeOfflineProject).ok)

        svc.navigateTo("scenario-book");let s=loader.item
        caseHeader(s,"温度首次达到")
        addSample(s,400,51);addExpect(s,0,0,400,400);addExpect(s,2,0,1,0)
        control(s,"scenarioRunAll").clicked();compare(s.summary.pass,1)
        control(s,"scenarioSave").clicked();verify(!s.dirty,s.notice)
        const sourceDigest=svc.activeProjectDigest

        svc.navigateTo("input-migration");const p=loader.item
        compare(p.objectName,"inputMigrationPage")
        win.width=720;win.height=500;svc.setTheme("dark");wait(3350)
        const name=control(p,"migrationNextId"), channel=control(p,"migrationNextChannel")
        name.text="deckCal"
        channel.text="DI2"
        click(p,"migrationPreview")
        verify(p.notice.includes("类型不一致"))
        tryVerify(()=>control(p,"migrationNotice").mapToItem(win.contentItem,0,0).y<win.height-25)
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/migration-incompatible-dark.png")
        compare(p.migration,null);compare(svc.activeProjectDigest,sourceDigest)

        channel.text="AI7"
        click(p,"migrationPreview")
        verify(p.migration!==null,p.notice)
        compare(p.migration.impacts.length,6)
        verify(control(p,"migrationImpactCounts").text.includes("工况样本 1"))
        const inWindow=(o)=>{const r=o.mapToItem(win.contentItem,0,0);return r.y>45&&r.y+o.height<win.height}
        wait(140) // Assert the viewport after the automatic positioning, not before it.
        tryVerify(()=>inWindow(control(p,"migrationIdentity"))&&inWindow(control(p,"migrationImpactCounts")))
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/migration-review-dark.png")
        click(p,"migrationCancel")
        compare(p.migration,null);compare(svc.activeProjectDigest,sourceDigest);compare(p.history.length,0)
        compare(Object.keys(svc.loadScenarioBook().document.reports).length,1)
        click(p,"migrationPreview");verify(p.migration!==null,p.notice)
        name.text="newUnreviewed"
        compare(p.migration,null);verify(p.notice.includes("重新预览"))
        name.text="deckCal"
        svc.setTheme("light");wait(100)
        click(p,"migrationPreview");verify(p.migration!==null,p.notice)
        wait(140) // Assert the viewport after the automatic positioning, not before it.
        tryVerify(()=>inWindow(control(p,"migrationIdentity"))&&inWindow(control(p,"migrationImpactCounts")))
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/migration-review-light.png")
        click(p,"migrationConfirm")
        verify(!p.warning,p.notice);compare(p.history.length,1)
        tryVerify(()=>inWindow(control(p,"migrationNotice")))
        grabImage(win.contentItem).save(SettingsTestFactory.evidenceDir()+"/migration-complete-light.png")
        verify(svc.activeProjectDigest!==sourceDigest)
        const target=svc.activeOfflineProject
        compare(target.workflow.inputs[0].physical,"AI7");compare(target.workflow.inputs[0].id,"deckCal")
        compare(target.workflow.actions[0].id,"deckProbe");compare(target.workflow.actions[0].text,"Original deckProbe")
        compare(target.workflow.actions[0].capture,"deckCal");compare(target.rxMap[0].input,"deckCal")
        svc.navigateTo("scenario-book");s=loader.item
        compare(s.summary.pending,1);compare(Object.keys(s.book.reports).length,0)
        control(s,"scenarioRunAll").clicked();compare(s.summary.pass,1)
        // Exit before exporting the migrated project or separately saving the run.
        compare(svc.virtualBench.connected,false)
    }

    function test_reader() {
        const svc=SettingsTestFactory.createPersistentScenarioService()
        verify(svc!==null)
        const win=createTemporaryObject(main,test,{service:svc});login(win,"reader")
        const loader=control(win.contentItem,"pageLoader")
        svc.navigateTo("config")
        verify(loader.item.readFile(SettingsTestFactory.evidenceFile("source-project.json")))
        compare(svc.activeOfflineProject.workflow.inputs[0].id,"deckProbe")
        svc.navigateTo("scenario-book");let s=loader.item
        compare(s.summary.pending,1);compare(Object.keys(s.book.reports).length,1)
        control(s,"scenarioRunAll").clicked();compare(s.summary.pass,1)
        // Do not let this freshly run report constitute an unsaved edit.
        control(s,"scenarioSave").clicked();verify(!s.dirty,s.notice)
        svc.navigateTo("input-migration");const p=loader.item
        compare(p.history.length,1)
        click(p,"migrationOpenAfter");verify(!p.warning,p.notice)
        compare(svc.activeOfflineProject.workflow.inputs[0].id,"deckCal")
        svc.navigateTo("scenario-book");s=loader.item
        compare(s.summary.pending,1);compare(Object.keys(s.book.reports).length,0)
        control(s,"scenarioRunAll").clicked();compare(s.summary.pass,1)
        control(s,"scenarioSave").clicked();verify(!s.dirty,s.notice)
        const transferred=SettingsTestFactory.evidenceFile("migrated-project.fshandoff")
        verify(svc.exportProjectHandoff(transferred).ok)
        const bundle=SettingsTestFactory.readJsonFile(transferred.toString())
        compare(bundle.project.workflow.inputs[0].physical,"AI7")
        compare(bundle.scenarios.cases[0].samples[0].physical,"AI7")
        verify(bundle.scenarios.reports===undefined)
        svc.navigateTo("input-migration")
        click(loader.item,"migrationOpenBefore");verify(!loader.item.warning,loader.item.notice)
        compare(svc.activeOfflineProject.workflow.inputs[0].id,"deckProbe")
        svc.navigateTo("scenario-book");s=loader.item
        compare(s.summary.pending,1);compare(Object.keys(s.book.reports).length,1)
    }
}
