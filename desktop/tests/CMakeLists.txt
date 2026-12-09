find_package(Qt6 6.8 REQUIRED COMPONENTS Test QuickTest)

add_executable(tst_settings_core
    tst_settings_core.cpp
)

target_link_libraries(tst_settings_core
    PRIVATE
        FireSystemCore
        Qt6::Core
        Qt6::Network
        Qt6::Test
)

add_test(NAME tst_settings_core COMMAND tst_settings_core -o -,txt)

add_executable(tst_settings_ui
    qml/tst_settings_main.cpp
)

target_include_directories(tst_settings_ui
    PRIVATE
        "${CMAKE_SOURCE_DIR}/third_party/FluentUI/src"
)

target_compile_definitions(tst_settings_ui
    PRIVATE
        FLUENTUI_BUILD_STATIC_LIB
        QUICK_TEST_SOURCE_DIR="${CMAKE_CURRENT_SOURCE_DIR}/qml"
)

target_link_libraries(tst_settings_ui
    PRIVATE
        FireSystemCore
        FireSystemUI
        FireSystemUIplugin
        Qt6::Core
        Qt6::Quick
        Qt6::QuickControls2
        Qt6::Widgets
        Qt6::QuickTest
        fluentui
        fluentuiplugin
)

add_test(NAME tst_settings_ui
    COMMAND tst_settings_ui -input "${CMAKE_CURRENT_SOURCE_DIR}/qml" -o -,txt
)

set_tests_properties(tst_settings_ui PROPERTIES
    ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_CONTROLS_STYLE=Basic"
)

add_executable(tst_simulation_journal tst_simulation_journal.cpp)
target_link_libraries(tst_simulation_journal PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_simulation_journal COMMAND tst_simulation_journal -o -,txt)

add_executable(tst_workflow_preview tst_workflow_preview.cpp)
target_link_libraries(tst_workflow_preview PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_workflow_preview COMMAND tst_workflow_preview -o -,txt)

add_executable(tst_graph_preview tst_graph_preview.cpp)
target_link_libraries(tst_graph_preview PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_graph_preview COMMAND tst_graph_preview -o -,txt)

add_executable(tst_virtual_device ../../common/preview/test_device.c ../../common/preview/image.c ../../common/preview/scan.c)
if(MSVC)
    target_compile_options(tst_virtual_device PRIVATE /UNDEBUG /O2)
else()
    target_compile_options(tst_virtual_device PRIVATE -UNDEBUG -O2)
endif()
add_test(NAME tst_virtual_device COMMAND tst_virtual_device)

add_executable(tst_portable_scan ../../common/preview/test_scan.c ../../common/preview/scan.c)
if(MSVC)
    target_compile_options(tst_portable_scan PRIVATE /UNDEBUG)
else()
    target_compile_options(tst_portable_scan PRIVATE -UNDEBUG)
endif()
add_test(NAME tst_portable_scan COMMAND tst_portable_scan)

add_executable(tst_offline_project tst_offline_project.cpp)
target_link_libraries(tst_offline_project PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_offline_project COMMAND tst_offline_project -o -,txt)

add_executable(tst_virtual_workbench tst_virtual_workbench.cpp)
target_compile_definitions(tst_virtual_workbench PRIVATE PROJECT_FIXTURES="${CMAKE_CURRENT_SOURCE_DIR}/../src/examples/projects")
target_link_libraries(tst_virtual_workbench PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_virtual_workbench COMMAND tst_virtual_workbench -o -,txt)
foreach(t tst_virtual_workbench tst_settings_ui)
    add_dependencies(${t} FireSystemVirtualController)
    add_custom_command(TARGET ${t} POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_FILE:FireSystemVirtualController> $<TARGET_FILE_DIR:${t}>)
endforeach()

add_executable(tst_device_identity ../../common/preview/test_identity.c ../../common/preview/identity.c)
if(MSVC)
    target_compile_options(tst_device_identity PRIVATE /UNDEBUG)
else()
    target_compile_options(tst_device_identity PRIVATE -UNDEBUG)
endif()
add_test(NAME tst_device_identity COMMAND tst_device_identity)
add_executable(tst_maintenance_adapters tst_maintenance_adapters.cpp)
target_link_libraries(tst_maintenance_adapters PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_maintenance_adapters COMMAND tst_maintenance_adapters -o -,txt)
