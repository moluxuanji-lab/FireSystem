// qmllint disable unqualified
import QtQuick
import QtTest
import FireSystem.UI

TestCase {
    id: root
    name: "GraphLinkWorkbench"
    when: windowShown
    width: 720
    height: 500

    Component { id: mainComp; Main {} }

    function fixture() {
        return {
            format:"firesystem.scan-graph", version:1, scanMs:100,
            inputs:[{id:"duct",physical:"DI1",kind:"digital",ttlMs:1000},
                    {id:"switchA",physical:"DI2",kind:"digital",ttlMs:1000},
                    {id:"switchB",physical:"DI3",kind:"digital",ttlMs:1000}],
            outputs:[{id:"light",physical:"DO5",maxPulseMs:250}], flags:[],
            nodes:[{id:"signal",op:"eq",input:"duct",value:1},
                   {id:"permitAlpha",op:"eq",input:"switchA",value:1},
                   {id:"permitBeta",op:"eq",input:"switchB",value:1},
                   {id:"qualified",op:"and",a:"signal",b:"permitAlpha"},
                   {id:"held",op:"held",a:"qualified",ms:200},
                   {id:"inverted",op:"not",a:"permitAlpha"}],
            actions:[{id:"qualified",op:"log",when:"held",code:"USER.DUCT",text:"note kept",capture:"duct"},
                     {id:"ventLamp",op:"pulse",when:"held",output:"light",ms:200}]
        }
    }

    function child(parent, name) {
        const item=findChild(parent,name)
        verify(item!==null,"missing "+name)
        return item
    }

    function open() {
        const svc=SettingsTestFactory.createService()
        const win=createTemporaryObject(mainComp,root,{service:svc})
        win.width=720; win.height=500
        svc.navigateTo("login")
        waitForRendering(win.contentItem)
        child(win.contentItem,"loginAccountInput").text="debug"
        child(win.contentItem,"loginPasswordInput").text="lince"
        child(win.contentItem,"loginSubmitButton").clicked()
        tryCompare(svc,"signedIn",true)
        const req=SettingsTestFactory.newTempFileUrl("graph-link-license-request.json")
        const lic=SettingsTestFactory.newTempFileUrl("graph-link-license.json")
        verify(svc.exportLicenseRequestToFile(req))
        verify(svc.importLicenseRequestForIssue(req))
        verify(svc.exportIssuedLicenseToFile(lic,"years",1,""))
        verify(svc.importLicenseFromFile(lic))
        tryCompare(svc,"unlocked",true)
        // The license confirmation banner overlays the right side of a narrow
        // workbench for 3.2s. The user would click once it is gone.
        wait(3300)
        const project=JSON.parse(JSON.stringify(svc.activeOfflineProject))
        project.projectId="graph-link-gui"
        project.name="区间通风模拟"
        project.workflow=fixture()
        verify(svc.activateOfflineProject(project).ok)
        svc.navigateTo("graph-designer")
        const loader=child(win.contentItem,"pageLoader")
        tryVerify(()=>!!loader.item && loader.item.objectName==="graphDesignerPage")
        return {win:win,svc:svc,page:loader.item}
    }

    function click(o,name) {
        const i=child(o.page,name)
        // Model-driven sections can change height on the first rendered
        // frame. Scroll as needed and prove the pointer target is on-screen.
        const onScreen=()=>{
            const p=i.mapToItem(o.page,i.width/2,i.height/2)
            return p.x>=0&&p.x<o.page.width&&p.y>=4&&p.y<o.page.height-4
        }
        for(let attempt=0;attempt<3&&!onScreen();++attempt){
            o.page.reveal(i)
            waitForRendering(o.win.contentItem)
            wait(45)
        }
        verify(i.visible&&i.enabled&&onScreen(),name+" is not in the viewport")
        mouseClick(i,Math.floor(i.width/2),Math.floor(i.height/2))
        wait(20)
    }

    function stable(page) { return JSON.stringify(page.canonical(page.graph)) }

    function capture(o, label) {
        const folder=SettingsTestFactory.evidenceDir()
        if(!folder)return
        waitForRendering(o.win.contentItem)
        const screenshot=grabImage(o.win.contentItem)
        screenshot.save(folder+"/"+label+".png")
    }

    function test_typed_preview_cancel_and_commit() {
        const o=open(),p=o.page
        const original=stable(p),applied=o.svc.activeProjectDigest
        o.svc.setTheme("dark")
        click(o,"graphCard-nodes-qualified")
        click(o,"graphLinkPort-b")
        const identity=child(p,"graphLinkIdentity")
        tryVerify(()=>identity.mapToItem(o.win.contentItem,0,0).y>=0
                       && identity.mapToItem(o.win.contentItem,0,0).y+identity.height<o.win.height)
        verify(identity.text.includes("qualified")&&identity.text.includes("输入 B"),identity.text)
        verify(child(p,"graphLinkBeforeAfter").text.includes("permitAlpha"))
        compare(child(p,"graphLinkSource").model.length,2)
        click(o,"graphCard-nodes-permitBeta")
        compare(p.linkCandidate,"permitBeta")
        if(SettingsTestFactory.evidenceDir()) {
            p.reveal(child(p,"graphLinkIdentity"))
            capture(o,"rewire-preview-dark-720x500")
        }
        compare(stable(p),original)
        compare(o.svc.activeProjectDigest,applied)
        click(o,"graphCard-nodes-held")
        compare(p.linkCandidate,"")
        verify(!child(p,"graphLinkConfirm").enabled)
        verify(child(p,"graphLinkNotice").text.includes("后续条件"))
        click(o,"graphLinkCancel")
        compare(stable(p),original)
        compare(p.linkEdit,null)
        const cancelled=child(p,"graphLinkNotice")
        tryVerify(()=>{
            const pt=cancelled.mapToItem(p,0,0)
            return cancelled.text.includes("已取消")&&pt.y>=0&&pt.y+cancelled.height<p.height
        })

        // Same ID in the two namespaces: only the selected action changes.
        click(o,"graphCard-actions-qualified")
        click(o,"graphLinkPort-when")
        verify(child(p,"graphLinkIdentity").text.includes("动作"))
        click(o,"graphCard-nodes-inverted")
        compare(p.linkCandidate,"inverted")
        click(o,"graphLinkConfirm")
        const expected=fixture()
        expected.actions[0].when="inverted"
        compare(stable(p),JSON.stringify(p.canonical(expected)))
        compare(o.svc.activeProjectDigest,applied)
        const confirmed=child(p,"graphLinkNotice")
        tryVerify(()=>{
            const pt=confirmed.mapToItem(p,0,0)
            return confirmed.text.includes("尚未应用")&&pt.y>=0&&pt.y+confirmed.height<p.height
        })
        verify(!o.svc.virtualBench.connected)
    }

    function test_pending_row_and_stale_preview() {
        const o=open(),p=o.page
        const original=stable(p),applied=o.svc.activeProjectDigest
        click(o,"graphCard-nodes-qualified")
        const field=child(p,"graphId")
        field.text="draft-not-committed"
        compare(p.rowPending,true)
        verify(!child(p,"graphLinkPort-b").enabled)
        click(o,"graphCard-nodes-permitBeta")
        compare(field.text,"draft-not-committed")
        compare(stable(p),original)
        click(o,"graphDiscardRow")
        compare(p.rowPending,false)

        click(o,"graphCard-nodes-qualified")
        click(o,"graphLinkPort-b")
        click(o,"graphCard-nodes-permitBeta")
        compare(p.linkCandidate,"permitBeta")
        click(o,"graphBlank")
        verify(!p.linkEdit)
        verify(!child(p,"graphLinkPreview").visible)
        compare(p.graph.nodes.length,0)
        compare(o.svc.activeProjectDigest,applied)
        verify(!o.svc.virtualBench.connected)
    }

    function test_project_switch_blocks_old_page() {
        const o=open(),p=o.page
        click(o,"graphReplay")
        verify(p.result&&p.result.ok)
        click(o,"graphCard-nodes-qualified")
        click(o,"graphLinkPort-b")
        click(o,"graphCard-nodes-permitBeta")
        compare(p.linkCandidate,"permitBeta")
        const other=JSON.parse(JSON.stringify(o.svc.activeOfflineProject))
        other.projectId="graph-link-other"
        other.name="另一个离线工程"
        other.workflow.nodes[3].b="permitBeta"
        verify(o.svc.activateOfflineProject(other).ok)
        tryCompare(p,"result",null)
        compare(p.linkEdit,null)
        verify(child(p,"graphLinkNotice").text.includes("工程已变化"))
        const current=o.svc.activeProjectDigest
        click(o,"graphLinkPort-b")
        compare(p.linkEdit,null)
        verify(child(p,"graphLinkNotice").text.includes("重新打开"))
        click(o,"graphApply")
        compare(o.svc.activeProjectDigest,current)
        compare(o.svc.activeOfflineProject.workflow.nodes[3].b,"permitBeta")
    }

    function test_project_switch_clears_replay_without_preview() {
        const o=open(),p=o.page
        click(o,"graphReplay")
        verify(p.result&&p.result.ok)
        compare(p.linkEdit,null)
        const other=JSON.parse(JSON.stringify(o.svc.activeOfflineProject))
        other.projectId="graph-link-new-no-preview"
        other.workflow.nodes[3].a="permitBeta"
        verify(o.svc.activateOfflineProject(other).ok)
        tryCompare(p,"result",null)
        verify(child(p,"graphProjectStamp").text.includes("旧工程草稿"))
        click(o,"graphReplay")
        compare(p.result,null)
        compare(o.svc.activeOfflineProject.workflow.nodes[3].a,"permitBeta")
    }

    function test_draft_then_explicit_apply() {
        const o=open(),p=o.page
        const initial=o.svc.activeProjectDigest
        o.svc.setTheme("light")
        if(SettingsTestFactory.evidenceDir()) {
            o.win.width=1280;o.win.height=780
        }
        click(o,"graphCard-nodes-qualified")
        click(o,"graphLinkPort-a")
        const picker=child(p,"graphLinkSource")
        verify(picker.enabled)
        compare(p.linkCandidate,"")
        verify(picker.displayText.includes("选择已有条件"))
        verify(!child(p,"graphLinkConfirm").enabled)
        p.reveal(picker);waitForRendering(o.win.contentItem)
        picker.forceActiveFocus(Qt.TabFocusReason)
        verify(picker.activeFocus)
        keyClick(Qt.Key_Space)
        tryVerify(()=>picker.popup.visible)
        keyClick(Qt.Key_End)
        keyClick(Qt.Key_Return)
        tryCompare(p,"linkCandidate","permitBeta")
        const accept=child(p,"graphLinkConfirm")
        accept.forceActiveFocus(Qt.TabFocusReason)
        verify(accept.activeFocus)
        keyClick(Qt.Key_Space)
        tryCompare(p,"linkEdit",null)
        compare(p.graph.nodes[3].a,"permitBeta")
        compare(p.graph.nodes[3].b,"permitAlpha")
        compare(o.svc.activeProjectDigest,initial)
        compare(o.svc.activeOfflineProject.workflow.nodes[3].a,"signal")
        capture(o,"rewire-draft-light-1280x780")
        click(o,"graphApply")
        compare(o.svc.activeOfflineProject.workflow.nodes[3].a,"permitBeta")
        verify(o.svc.activeProjectDigest!==initial)
        verify(!o.svc.virtualBench.connected)
    }
}
