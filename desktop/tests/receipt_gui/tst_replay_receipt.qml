// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id:test
    name:"ReplayReceiptWorkbench"
    when:windowShown
    Component {id:main;Main {}}
    Component {id:witness;SignalSpy {signalName:"clicked"}}

    function get(parent,name){const o=findChild(parent,name);verify(o!==null,name);return o}
    function click(p,target){
        const s=createTemporaryObject(witness,p,{target:target})
        p.reveal(target)
        let last=-1000
        let stable=0
        for(let i=0;i<16 && stable<2;++i) {
            wait(50)
            const y=target.mapToItem(p,0,0).y
            if(y<8 || y+target.height>p.height-8) {
                stable=0
                p.reveal(target)
            } else {
                stable=Math.abs(y-last)<=1?stable+1:0
            }
            last=y
        }
        verify(stable>=2,target.objectName+" is visibly in the settled viewport")
        mouseClick(target)
        tryCompare(s,"count",1,2500,target.objectName+" visibly received a real pointer click")
    }
    function login(win,role){
        const svc=win.service
        svc.navigateTo("login")
        get(win.contentItem,"loginAccountInput").text="debug"
        get(win.contentItem,"loginPasswordInput").text="lince"
        get(win.contentItem,"loginSubmitButton").clicked()
        tryCompare(svc,"signedIn",true)
        if(!svc.licensed){
            const req=SettingsTestFactory.evidenceFile(role+"-lic-request.json")
            const lic=SettingsTestFactory.evidenceFile(role+"-license.json")
            verify(svc.exportLicenseRequestToFile(req));verify(svc.importLicenseRequestForIssue(req))
            verify(svc.exportIssuedLicenseToFile(lic,"years",1,""));verify(svc.importLicenseFromFile(lic))
        }
        tryCompare(svc,"unlocked",true)
    }
    function writePack(svc,right) {
        const p=JSON.parse(JSON.stringify(svc.activeOfflineProject))
        p.projectId=right?"receipt-demo-right":"receipt-demo-left"
        p.name="不能进入凭条的工程名";p.rxMap=[]
        p.workflow={format:"firesystem.scan-graph",version:1,scanMs:100,
            inputs:[{id:"flag",physical:"DI2",kind:"digital",ttlMs:900}],outputs:[],flags:[],
            nodes:[{id:"ready",op:"eq",input:"flag",value:1},{id:"steady",op:"held",a:"ready",ms:200}],
            actions:[{id:"mark",op:"log",when:right?"steady":"ready",code:"USER.RECEIPT",text:"保留在原包的文案"}]}
        const r=svc.activateOfflineProject(p);verify(r.ok,JSON.stringify(r))
        const book={format:"firesystem.scenario-book",version:1,projectId:p.projectId,cases:[
            {id:"case-1",name:"凭条样例",endMs:500,samples:[{timeMs:100,input:"flag",physical:"DI2",value:1}],
             expectations:[{kind:"occurs",subject:"mark",code:"USER.RECEIPT",fromMs:right?300:100,toMs:right?300:100}]}],
             reports:{}}
        const b=svc.saveScenarioBook(book);verify(b.ok,JSON.stringify(b))
        const f=svc.exportProjectHandoff(SettingsTestFactory.evidenceFile(right?"right.fshandoff":"left.fshandoff"))
        verify(f.ok,JSON.stringify(f))
    }
    function state(svc) {
        return JSON.stringify({active:svc.activeOfflineProject,book:svc.loadScenarioBook(),
                               draft:svc.uiDraft("project"),bench:svc.virtualBench})
    }
    function test_author(){
        const svc=SettingsTestFactory.createCleanHandoffService("author")
        const win=createTemporaryObject(main,test,{service:svc}); login(win,"author")
        writePack(svc,false);writePack(svc,true)
        const loader=get(win.contentItem,"pageLoader")
        svc.navigateTo("project-review");const p=loader.item
        const before=state(svc)
        const left=SettingsTestFactory.evidenceFile("left.fshandoff"),right=SettingsTestFactory.evidenceFile("right.fshandoff")
        const name=SettingsTestFactory.evidenceFile("receipt.fsreceipt")
        p.chooseFile(0,left);p.chooseFile(1,right)
        svc.selectHandoffReplayCase("case-1")
        wait(3300)
        click(p,get(p,"handoffReplayRun"))
        compare(p.review.replay.right.status,"fail")
        click(p,get(p,"handoffReplayGoToReceipt"))
        const dlg=get(p,"replayReceiptSaveDialog")
        dlg.rejected()
        verify(get(p,"replayReceiptSaveStatus").text.includes("未写文件"))
        dlg.selectedFile=name;dlg.accepted()
        verify(get(p,"replayReceiptSaveStatus").text.includes("已创建新凭条"))
        dlg.selectedFile=name;dlg.accepted()
        verify(get(p,"replayReceiptSaveStatus").text.includes("目标已存在"))
        compare(state(svc),before)
    }
    function test_cold_reviewer(){
        const svc=SettingsTestFactory.createCleanHandoffService("reader")
        const win=createTemporaryObject(main,test,{service:svc});login(win,"reader")
        win.width=720;win.height=500;svc.setTheme("dark")
        const loader=get(win.contentItem,"pageLoader")
        svc.navigateTo("config");get(loader.item,"offlineProjectName").text="本机草稿不改"
        svc.navigateTo("project-review");const p=loader.item
        const before=state(svc)
        const dialog=get(p,"replayReceiptOpenDialog")
        dialog.selectedFile=SettingsTestFactory.evidenceFile("receipt.fsreceipt");dialog.accepted()
        const outcome=get(p,"replayReceiptOutcome"),run=get(p,"replayReceiptVerify")
        verify(outcome.text.includes("未复核"));verify(run.disabled)
        verify(get(p,"replayReceiptRightRecord").text.includes("失败"))
        const l=SettingsTestFactory.evidenceFile("left.fshandoff"),r=SettingsTestFactory.evidenceFile("right.fshandoff")
        wait(3300)
        p.chooseFile(0,r);p.chooseFile(1,l)
        click(p,run);verify(outcome.text.includes("摘要不同"))
        verify(!p.review.receipt.verification.rerun)
        p.chooseFile(0,l);p.chooseFile(1,r)
        verify(outcome.text.includes("未复核"))
        click(p,run);verify(outcome.text.includes("与凭条记录一致"))
        function inView(o){const y=o.mapToItem(win.contentItem,0,0).y;return y>=45&&y+o.height<=win.height}
        function actionsAndVerdictVisible() {
            return inView(outcome) && inView(run) && inView(get(p,"replayReceiptSave")) && inView(get(p,"replayReceiptOpen"))
        }
        tryVerify(actionsAndVerdictVisible,2000,"dark receipt verdict and all actions are visible without a scrollbar action")
        verify(get(p,"replayReceiptRightRerun").text.includes("失败"))
        svc.setTheme("light");wait(100)
        click(p,run)
        verify(outcome.text.includes("与凭条记录一致"))
        tryVerify(actionsAndVerdictVisible,2000,"light receipt verdict and all actions are visible without a scrollbar action")
        verify(!p.review.replay.caseId)
        p.chosenSide=1;get(p,"projectReviewDialog").rejected()
        verify(outcome.text.includes("未复核"));verify(run.disabled)
        dialog.rejected()
        verify(!p.review.receipt.recorded.caseId)
        compare(state(svc),before)
    }
}
