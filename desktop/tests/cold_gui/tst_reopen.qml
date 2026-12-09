import QtQuick
import QtTest
import FluentUI
import FireSystem.UI

// A distinct OS process runs this suite after the Qt process which built both
// graphs from blank has completely exited. Only the two exported files cross.
TestCase {
    id: root
    name: "ColdProject"
    when: windowShown
    width: 1120; height: 740
    Component { id: mainWindow; Main {} }
    function test_open_switch_and_resave() {
        const service = SettingsTestFactory.createService()
        const win = createTemporaryObject(mainWindow, root, { service: service })
        verify(win !== null)
        service.navigateTo("login")
        const ui = win.contentItem
        findChild(ui,"loginAccountInput").text="debug"
        findChild(ui,"loginPasswordInput").text="lince"
        findChild(ui,"loginSubmitButton").clicked()
        tryCompare(service,"signedIn",true)
        const req = SettingsTestFactory.newTempFileUrl("req.json"),
              lic = SettingsTestFactory.newTempFileUrl("lic.json")
        verify(service.exportLicenseRequestToFile(req))
        verify(service.importLicenseRequestForIssue(req))
        verify(service.exportIssuedLicenseToFile(lic,"years",1,""))
        verify(service.importLicenseFromFile(lic))
        tryCompare(service,"unlocked",true)
        const loader=findChild(ui,"pageLoader")
        for (const key of ["widetemp-sim","two-zone-sim","widetemp-sim"]) {
            service.navigateTo("config")
            const page=loader.item, source=SettingsTestFactory.evidenceFile(key+".json")
            const original=SettingsTestFactory.readJsonFile(source)
            verify(page.readFile(source))
            compare(page.readForm(),original)
            compare(page.readForm(),service.readSimulationTemplate(key).project)
            const hash=service.activeProjectDigest
            compare(hash.length,64)
            service.navigateTo("workflow")
            compare(loader.item.graph,original.workflow)
            service.navigateTo("monitor")
            if (!service.virtualBench.connected) findChild(loader.item,"benchConnect").clicked()
            findChild(loader.item,"benchInstall").clicked()
            verify(!loader.item.rejected,loader.item.latest)
            compare(service.virtualBench.targetDigest,hash)
            service.navigateTo("config")
            verify(service.exportOfflineProject(SettingsTestFactory.evidenceFile("cold-"+key+".json"),loader.item.readForm()).ok)
        }
    }
}
