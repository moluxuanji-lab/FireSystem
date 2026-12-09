set(CORE_TARGET ${PROJECT_NAME}Core)
set(UI_TARGET ${PROJECT_NAME}UI)
set(APP_TARGET ${PROJECT_NAME}App)

qt_add_library(${CORE_TARGET} STATIC
    core/I18nCatalog.h
    core/I18nCatalog.cpp
    core/TransportClients.h
    core/TransportClients.cpp
    core/VciCanPort.h
    core/VciCanPort.cpp
    core/MaintenanceAdapters.h
    core/MaintenanceAdapters.cpp
    core/VirtualWorkbench.h
    core/VirtualWorkbench.cpp
    core/ProjectImage.cpp
    core/ProjectImage.h
    ../../common/preview/link.c
    ../../common/preview/link.h
    ../../common/preview/image.c
    ../../common/preview/image.h
    ../../common/preview/scan.c
    ../../common/preview/scan.h
    core/GraphPreview.cpp
    core/GraphPreview.h
    core/OfflineProject.h
    core/OfflineProject.cpp
    core/WorkflowPreview.cpp
    core/WorkflowPreview.h
    core/SimulationJournal.cpp
    core/SimulationJournal.h
    core/AccountManager.h
    core/AccountManager.cpp
    core/OfflineFileManager.h
    core/OfflineFileManager.cpp
    core/PreferencesManager.h
    core/PreferencesManager.cpp
    core/TemplateReviewManager.h
    core/TemplateReviewManager.cpp
    core/SettingsService.h
    core/SettingsService.cpp
)

target_include_directories(${CORE_TARGET}
    PUBLIC
        "${CMAKE_CURRENT_SOURCE_DIR}"
        "${CMAKE_CURRENT_SOURCE_DIR}/../../common/preview"
)

target_link_libraries(${CORE_TARGET}
    PUBLIC
        Qt6::Core
        Qt6::Network
)

set(QML_IMPORT_PATH
    "${CMAKE_BINARY_DIR}/qml"
    "${CMAKE_BINARY_DIR}/third_party/FluentUI/src"
    CACHE STRING "QML import paths" FORCE
)

qt_add_library(${UI_TARGET} STATIC)

set_source_files_properties(qml/components/WorkbenchStyle.qml PROPERTIES QT_QML_SINGLETON_TYPE TRUE)

qt_add_qml_module(${UI_TARGET}
    URI FireSystem.UI
    VERSION 1.0
    RESOURCE_PREFIX /qt/qml
    OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/qml/FireSystem/UI"
    IMPORT_PATH "${CMAKE_BINARY_DIR}/third_party/FluentUI/src"
    IMPORTS
        FluentUI
    RESOURCES
        qml/components/firesystem.svg
        examples/sample.simlog.json
        examples/projects/catalog.json
        examples/projects/widetemp-sim.json
        examples/projects/two-zone-sim.json
    QML_FILES
        Main.qml
        FluentUIDeps.qml
        qml/components/SectionCard.qml
        qml/components/KeyValueList.qml
        qml/components/NoticeBanner.qml
        qml/components/StatusChip.qml
        qml/components/PageHeader.qml
        qml/components/WorkbenchButton.qml
        qml/components/WorkbenchComboBox.qml
        qml/components/WorkbenchGlyphs.js
        qml/components/WorkbenchHeader.qml
        qml/components/WorkbenchIcon.qml
        qml/components/WorkbenchNavButton.qml
        qml/components/WorkbenchPage.qml
        qml/components/WorkbenchSidebar.qml
        qml/components/WorkbenchStyle.qml
        qml/pages/VirtualWorkbenchPage.qml
        qml/pages/GraphDesignerPage.qml
        qml/pages/ProjectProfilePage.qml
        qml/pages/WorkflowPreviewPage.qml
        qml/pages/SimulationLogsPage.qml
        qml/pages/LoginPage.qml
        qml/pages/SettingsPage.qml
        qml/pages/SettingsAccountsPage.qml
        qml/pages/SettingsLicensePage.qml
        qml/pages/SettingsTemplatesPage.qml
        qml/pages/SettingsGeneralPage.qml
        qml/pages/SettingsAboutPage.qml
)

target_link_libraries(${UI_TARGET}
    PUBLIC
        ${CORE_TARGET}
        Qt6::Quick
        Qt6::QuickControls2
        fluentui
        fluentuiplugin
)

qt_add_executable(${APP_TARGET}
    main.cpp
)

set_target_properties(${APP_TARGET} PROPERTIES
    OUTPUT_NAME "${PROJECT_NAME}"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin"
    MACOSX_BUNDLE_BUNDLE_VERSION ${PROJECT_VERSION}
    MACOSX_BUNDLE_SHORT_VERSION_STRING ${PROJECT_VERSION}
    MACOSX_BUNDLE TRUE
    WIN32_EXECUTABLE TRUE
)

target_include_directories(${APP_TARGET}
    PRIVATE
        "${CMAKE_SOURCE_DIR}/third_party/FluentUI/src"
)

target_compile_definitions(${APP_TARGET}
    PRIVATE
        APP_NAME="${PROJECT_NAME}"
        APP_VERSION="${PROJECT_VERSION}"
        FLUENTUI_BUILD_STATIC_LIB
)

target_link_libraries(${APP_TARGET}
    PRIVATE
        ${CORE_TARGET}
        ${UI_TARGET}
        ${UI_TARGET}plugin
        Qt6::Quick
        Qt6::QuickControls2
        Qt6::Widgets
        Qt6::PrintSupport
        fluentui
        fluentuiplugin
)

if(WIN32)
    set(APP_INSTALL_BINDIR ".")
else()
    set(APP_INSTALL_BINDIR "${CMAKE_INSTALL_BINDIR}")
endif()

install(TARGETS ${APP_TARGET}
    COMPONENT App
    BUNDLE DESTINATION .
    LIBRARY DESTINATION ${CMAKE_INSTALL_LIBDIR}
    RUNTIME DESTINATION ${APP_INSTALL_BINDIR}
)

qt_generate_deploy_qml_app_script(
    TARGET ${APP_TARGET}
    OUTPUT_SCRIPT deploy_script
    NO_UNSUPPORTED_PLATFORM_ERROR
)

if(WIN32)
    install(CODE "set(QT_DEPLOY_BIN_DIR \".\")" COMPONENT App)
endif()

install(SCRIPT ${deploy_script} COMPONENT App)

# Local stdio-only companion; it links exactly the controller graph, image,
# simulated links and protocol shared with the Zephyr native simulator.
set(VIRTUAL_SOURCES "${CMAKE_CURRENT_SOURCE_DIR}/../../firmware/app/src")
add_executable(FireSystemVirtualController sim/controller_store.cpp "${VIRTUAL_SOURCES}/board_identity.c" ../../common/preview/identity.c "${VIRTUAL_SOURCES}/sim_endpoint.c"
    ../../common/preview/scan.c ../../common/preview/image.c ../../common/preview/link.c)
target_include_directories(FireSystemVirtualController PRIVATE ../../common/preview "${VIRTUAL_SOURCES}")
target_link_libraries(FireSystemVirtualController PRIVATE Qt6::Core)
add_executable(FireSystemVirtualProbe sim/virtual_probe.cpp)
target_link_libraries(FireSystemVirtualProbe PRIVATE Qt6::Core)
set_target_properties(FireSystemVirtualController FireSystemVirtualProbe PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin")
add_dependencies(${APP_TARGET} FireSystemVirtualController FireSystemVirtualProbe)
if(APPLE)
    add_custom_command(TARGET ${APP_TARGET} POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_FILE:FireSystemVirtualController> $<TARGET_FILE:FireSystemVirtualProbe> $<TARGET_FILE_DIR:${APP_TARGET}>)
else()
    install(TARGETS FireSystemVirtualController FireSystemVirtualProbe RUNTIME DESTINATION ${APP_INSTALL_BINDIR} COMPONENT App)
endif()

# Source-only optional SDK type check. Do not enable or register physical
# transports in the workstation simulator.
set(FIRESYSTEM_VCI_HEADERS "" CACHE PATH "Operator-supplied directory containing classic ZLG ControlCAN.h")
if(WIN32 AND FIRESYSTEM_VCI_HEADERS)
    add_library(FireSystemVciSdkCheck OBJECT ../integrations/ZlgControlCan.cpp)
    target_include_directories(FireSystemVciSdkCheck PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}" "${FIRESYSTEM_VCI_HEADERS}")
    target_link_libraries(FireSystemVciSdkCheck PRIVATE Qt6::Core)
endif()
