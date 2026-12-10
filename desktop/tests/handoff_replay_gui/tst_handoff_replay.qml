// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: test
    name: "HandoffReplayWorkbench"
    when:windowShown
    Component {id:main;Main {}}

    function get(parent, name) {const o=findChild(parent,name);verify(o!==null,name);return o}
    function login(win,role) {
        const svc=win.service
        svc.navigateTo("login")
        get(win.contentItem,"loginAccountInput").text="debug"
        get(win.contentItem,"loginPasswordInput").text="lince"
        get(win.contentItem,"loginSubmitButton").clicked()
        tryCompare(svc,"signedIn",true)
        if(!svc.licensed) {
            const req=SettingsTestFactory.evidenceFile(role+"-lic-request.json")
            const lic=SettingsTestFactory.evidenceFile(role+"-license.json")
            verify(svc.exportLicenseRequestToFile(req));verify(svc.importLicenseRequestForIssue(req))
            verify(svc.exportIssuedLicenseToFile(lic,"years",1,""));verify(svc.importLicenseFromFile(lic))
        }
        tryCompare(svc,"unlocked",true)
    }
    function click(p, target) {
        p.reveal(target);wait(110);mouseClick(target)
    }
    function cases(id, candidate) {
        const expectations=[{kind:"occurs",subject:"mark",code:"USER.PANEL",fromMs:candidate?300:90,toMs:310},
                            {kind:"output",subject:"lamp",on:false}]
        return {format:"firesystem.scenario-book",version:1,projectId:id,cases:[
                {id:"case-1", name:"同一个左侧工况", endMs:500,
                 samples:[{timeMs:100,input:"ack",physical:"DI2",value:1}],expectations:expectations},
                {id:"case-2", name:"<b>第二条独立工况</b>", endMs:500, samples:[],
                 expectations:[{kind:"output",subject:"lamp",on:false}]}],reports:{}}
    }
    function project(svc,id,delayed) {
        const p=JSON.parse(JSON.stringify(svc.activeOfflineProject))
        p.projectId=id;p.name="检修面板"
        p.workflow={format:"firesystem.scan-graph",version:1,scanMs:100,
            inputs:[{id:"ack",physical:"DI2",kind:"digital",ttlMs:900}],
            outputs:[{id:"lamp",physical:"DO2",maxPulseMs:300}], flags:[],
            nodes:[{id:"on",op:"eq",input:"ack",value:1},{id:"steady",op:"held",a:"on",ms:200}],
            actions:[{id:"mark",op:"log",when:delayed?"steady":"on",code:"USER.PANEL",text:"模拟检修日志"}]}
        p.rxMap=[]
        return p
    }
    function test_author() {
        const svc=SettingsTestFactory.createCleanHandoffService("author")
        const win=createTemporaryObject(main,test,{service:svc});login(win,"author")
        for(const side of ["left","right"]) {
            const p=project(svc,"r9-gui-"+side,side==="right")
            const r=svc.activateOfflineProject(p);verify(r.ok,JSON.stringify(r))
            const b=svc.saveScenarioBook(cases(p.projectId,side==="right"));verify(b.ok,JSON.stringify(b))
            const f=svc.exportProjectHandoff(SettingsTestFactory.evidenceFile(side+".fshandoff"))
            verify(f.ok,JSON.stringify(f))
        }
        compare(svc.virtualBench.connected,false)
    }
    function test_reader() {
        const svc=SettingsTestFactory.createCleanHandoffService("reader")
        const win=createTemporaryObject(main,test,{service:svc});login(win,"reader")
        win.width=720;win.height=500;svc.setTheme("dark")
        const loader=get(win.contentItem,"pageLoader")
        svc.navigateTo("config")
        get(loader.item,"offlineProjectName").text="这份参数草稿不能被改"
        svc.navigateTo("project-review")
        const p=loader.item
        tryCompare(p,"objectName","projectReviewPage")
        const before=JSON.stringify({active:svc.activeOfflineProject,draft:svc.uiDraft("project"),
                                      book:svc.loadScenarioBook(),virtualBench:svc.virtualBench})
        verify(before.includes("这份参数草稿不能被改"))
        const original=SettingsTestFactory.evidenceFile("left.fshandoff")
        const copy=SettingsTestFactory.evidenceFile("replacement-copy.fshandoff")
        verify(SettingsTestFactory.replaceReviewFixture("right.fshandoff"))
        p.chooseFile(0,original);p.chooseFile(1,copy)
        const box=get(p,"handoffReplayCase"),run=get(p,"handoffReplayRun")
        compare(box.count,2);verify(run.disabled)
        wait(3400) // Wait for the local activation notice to leave before clicking.
        function select(n) {
            p.reveal(box);wait(130)
            box.forceActiveFocus()
            keyClick(Qt.Key_Space);tryVerify(()=>box.popup.visible,2000,"case menu must open on keyboard")
            keyClick(n===0?Qt.Key_Home:Qt.Key_End)
            const listing=box.popup.contentItem
            tryVerify(()=>!!listing.itemAtIndex(n))
            const item=listing.itemAtIndex(n)
            tryVerify(()=>item.highlighted)
            const row=get(item,"handoffReplayCaseOption")
            const bg=get(item,"handoffReplayCaseOptionBackground")
            function luminance(rgb) {
                const channel=x=>x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4)
                return 0.2126*channel(rgb.r)+0.7152*channel(rgb.g)+0.0722*channel(rgb.b)
            }
            const fgY=luminance(row.color), bgY=luminance(bg.color)
            verify((Math.max(fgY,bgY)+0.05)/(Math.min(fgY,bgY)+0.05)>=4.5,
                "highlighted case label must be readable in the active theme")
            if(n===1) {
                compare(row.textFormat,Text.PlainText)
                compare(row.text,"<b>第二条独立工况</b>")
            }
            keyClick(Qt.Key_Return)
            tryCompare(box,"currentIndex",n)
            tryCompare(p.review,"replayCaseId","case-"+(n+1))
        }
        select(0);verify(!run.disabled)
        click(p,run)
        tryCompare(p.review.replay,"status","different")
        const r=p.review.replay
        compare(r.left.status,"pass");compare(r.right.status,"pass")
        compare(r.left.caseSha256,r.right.caseSha256)
        compare(r.assertions[0].left.timeMs,100);compare(r.assertions[0].right.timeMs,300)
        const status=get(p,"handoffReplayOutcome")
        function within(o) {const y=o.mapToItem(win.contentItem,0,0).y;return y>=45&&y+o.height<=win.height}
        tryVerify(()=>within(status),2000,"Clicked replay must bring the result into the narrow window")
        verify(get(p,"handoffReplayCaseIdentity").text.includes(r.caseSha256))
        const first=get(p,"handoffReplayAssertion1")
        verify(get(first,"handoffReplayAssertionLeft").text.includes("100 ms"))
        verify(get(first,"handoffReplayAssertionRight").text.includes("300 ms"))
        select(1)
        const shown=get(box,"handoffReplayCaseDisplay")
        compare(shown.textFormat,Text.PlainText)
        verify(shown.text.includes("<b>第二条独立工况</b>"))
        verify(!p.review.replay.caseId)
        click(p,run)
        tryCompare(p.review.replay,"status","same")
        svc.setTheme("light");wait(100)
        select(0) // Verify PlainText contrast in the light theme as well.
        click(p,run)
        tryCompare(p.review.replay,"status","different")
        verify(SettingsTestFactory.replaceReviewFixture("left.fshandoff"))
        tryVerify(()=>p.review.sources[1].status==="stale",3500)
        verify(!p.review.replay.caseId)
        verify(run.disabled)
        tryVerify(()=>within(status),2000,"stale replay notice must remain visible")
        p.chosenSide=1;get(p,"projectReviewDialog").rejected()
        tryCompare(p.review.sources[1],"status","cancelled")
        verify(!p.review.replay.caseId)
        compare(JSON.stringify({active:svc.activeOfflineProject,draft:svc.uiDraft("project"),
                                 book:svc.loadScenarioBook(),virtualBench:svc.virtualBench}),before)
    }
}
