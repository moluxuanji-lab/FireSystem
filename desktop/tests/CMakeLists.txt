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
        "${CMAKE_CURRENT_SOURCE_DIR}/../src"
        "${CMAKE_SOURCE_DIR}/third_party/FluentUI/src"
)

target_compile_definitions(tst_settings_ui
    PRIVATE
        FLUENTUI_BUILD_STATIC_LIB
        QUICK_TEST_SOURCE_DIR="${CMAKE_CURRENT_SOURCE_DIR}/qml"
)

target_link_libraries(tst_settings_ui
    PRIVATE
        # The static QML plugin brings the backing UI, Core and FluentUI
        # transitively. Listing those archives again repeats them on Darwin.
        FireSystemUIplugin
        Qt6::Core
        Qt6::Quick
        Qt6::QuickControls2
        Qt6::Widgets
        Qt6::QuickTest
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
    target_compile_options(tst_virtual_device PRIVATE /O2)
else()
    target_compile_options(tst_virtual_device PRIVATE -O2)
endif()
add_test(NAME tst_virtual_device COMMAND tst_virtual_device)

add_executable(tst_portable_scan ../../common/preview/test_scan.c ../../common/preview/scan.c)
add_test(NAME tst_portable_scan COMMAND tst_portable_scan)

add_executable(tst_offline_project tst_offline_project.cpp)
target_link_libraries(tst_offline_project PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_offline_project COMMAND tst_offline_project -o -,txt)

add_executable(tst_virtual_workbench tst_virtual_workbench.cpp)
target_compile_definitions(tst_virtual_workbench PRIVATE PROJECT_FIXTURES="${CMAKE_CURRENT_SOURCE_DIR}/../src/examples/projects")
target_link_libraries(tst_virtual_workbench PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_virtual_workbench COMMAND tst_virtual_workbench -o -,txt)
foreach(t tst_virtual_workbench tst_settings_ui)
    add_dependencies(${t} FireSystemVirtualController FireSystemVirtualProbe)
    add_custom_command(TARGET ${t} POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_FILE:FireSystemVirtualController> $<TARGET_FILE:FireSystemVirtualProbe> $<TARGET_FILE_DIR:${t}>)
endforeach()

add_executable(tst_device_identity ../../common/preview/test_identity.c ../../common/preview/identity.c)
add_test(NAME tst_device_identity COMMAND tst_device_identity)
add_executable(tst_maintenance_adapters tst_maintenance_adapters.cpp)
target_link_libraries(tst_maintenance_adapters PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_maintenance_adapters COMMAND tst_maintenance_adapters -o -,txt)

# Dedicated cold reader cannot see the first Qt process' memory or temporary
# settings. File input is authored in the production graph and parameter pages.
find_package(Python3 COMPONENTS Interpreter REQUIRED)
add_test(NAME tst_gui_project_cold_restart COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_cold_projects.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}")

add_executable(tst_transport_clients tst_transport_clients.cpp)
target_link_libraries(tst_transport_clients PRIVATE FireSystemCore Qt6::Test)
add_dependencies(tst_transport_clients FireSystemVirtualProbe)
add_test(NAME tst_transport_clients COMMAND ${CMAKE_COMMAND} -E env "FIRESYSTEM_FAKE_COMMANDER=$<TARGET_FILE:FireSystemVirtualProbe>" $<TARGET_FILE:tst_transport_clients> -o -,txt)

add_library(fake_vci SHARED vci_fixture/fixture.cpp)
target_link_libraries(fake_vci PRIVATE Qt6::Core)
add_executable(tst_vci_binding tst_vci_binding.cpp ../integrations/ZlgControlCan.cpp)
target_compile_definitions(tst_vci_binding PRIVATE FIRESYSTEM_VCI_FIXTURE)
target_include_directories(tst_vci_binding PRIVATE "${CMAKE_CURRENT_SOURCE_DIR}/vci_fixture")
target_link_libraries(tst_vci_binding PRIVATE FireSystemCore Qt6::Test)
add_dependencies(tst_vci_binding fake_vci)
add_test(NAME tst_vci_binding COMMAND ${CMAKE_COMMAND} -E env "FIRESYSTEM_FAKE_VCI=$<TARGET_FILE:fake_vci>" $<TARGET_FILE:tst_vci_binding> -o -,txt)

add_executable(tst_registered_tools tst_registered_tools.cpp)
target_link_libraries(tst_registered_tools PRIVATE FireSystemCore Qt6::Test)
foreach(t tst_registered_tools tst_settings_ui)
    add_dependencies(${t} FireSystemVirtualTerminalPeer FireSystemVirtualUsbcan FireSystemVirtualProbe)
    add_custom_command(TARGET ${t} POST_BUILD COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_FILE:FireSystemVirtualTerminalPeer> $<TARGET_FILE:FireSystemVirtualUsbcan> $<TARGET_FILE:FireSystemVirtualProbe> $<TARGET_FILE_DIR:${t}>)
endforeach()
add_test(NAME tst_registered_tools COMMAND tst_registered_tools -o -,txt)

add_executable(tst_scenario_book tst_scenario_book.cpp)
target_link_libraries(tst_scenario_book PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_scenario_book COMMAND tst_scenario_book -o -,txt)
add_test(NAME tst_scenario_gui_cold_restart COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_scenario_cold_restart.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/scenarios_gui")

add_executable(tst_project_handoff tst_project_handoff.cpp)
target_link_libraries(tst_project_handoff PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_project_handoff COMMAND tst_project_handoff -o -,txt)
add_test(NAME tst_project_handoff_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_handoff_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/handoff_gui")

add_executable(tst_input_migration tst_input_migration.cpp)
target_link_libraries(tst_input_migration PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_input_migration COMMAND tst_input_migration -o -,txt)
add_test(NAME tst_input_migration_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_input_migration_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/migration_gui")

add_executable(tst_project_comparison tst_project_comparison.cpp)
target_link_libraries(tst_project_comparison PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_project_comparison COMMAND tst_project_comparison -o -,txt)
add_test(NAME tst_project_comparison_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_project_comparison_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/comparison_gui")

add_executable(tst_scan_inspection tst_scan_inspection.cpp)
target_link_libraries(tst_scan_inspection PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_scan_inspection COMMAND tst_scan_inspection -o -,txt)
add_test(NAME tst_scan_inspection_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_scan_inspection_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/scenarios_gui")

add_executable(tst_project_copy tst_project_copy.cpp)
target_link_libraries(tst_project_copy PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_project_copy COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_project_copy_gui.py" --native "$<TARGET_FILE:tst_project_copy>")
add_test(NAME tst_project_copy_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_project_copy_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/handoff_gui")

add_executable(tst_graph_connection tst_graph_connection.cpp)
target_link_libraries(tst_graph_connection PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_graph_connection COMMAND tst_graph_connection -o -,txt)
add_test(NAME tst_graph_connection_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_graph_connection_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/graph_connection_gui")

add_executable(tst_handoff_replay tst_handoff_replay.cpp)
target_link_libraries(tst_handoff_replay PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_handoff_replay COMMAND tst_handoff_replay -o -,txt)
add_test(NAME tst_handoff_replay_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_handoff_replay_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/handoff_replay_gui")

add_executable(tst_replay_receipt tst_replay_receipt.cpp)
target_link_libraries(tst_replay_receipt PRIVATE FireSystemCore Qt6::Test)
add_test(NAME tst_replay_receipt COMMAND tst_replay_receipt -o -,txt)
add_test(NAME tst_replay_receipt_gui COMMAND ${Python3_EXECUTABLE}
    "${CMAKE_CURRENT_SOURCE_DIR}/test_replay_receipt_gui.py" "$<TARGET_FILE:tst_settings_ui>" "${CMAKE_CURRENT_SOURCE_DIR}/receipt_gui")
