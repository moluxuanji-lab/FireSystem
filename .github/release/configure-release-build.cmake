# The pinned FluentUI subproject discovers X11 below its own scope. Qt's
# generated plugin dependency graph also needs the imported target in the
# desktop parent scope. Discover it here instead of disabling the warning.
if(CMAKE_SYSTEM_NAME STREQUAL "Linux" AND CMAKE_PROJECT_NAME STREQUAL "FireSystem")
    find_package(X11 REQUIRED)
endif()

# Build-only overlay for Qt 6.10's macOS offscreen theme: that theme chooses
# "Sans Serif", a generic alias the CoreText font database does not provide.
# Keep the checked-out product/tests untouched and keep warnings fatal in the
# historical wrappers. Only the test runner gets a concrete platform font.
function(_firesystem_macos_offscreen_test_font)
    if(NOT TARGET tst_settings_ui)
        message(FATAL_ERROR "Expected the desktop Qt QuickTest runner")
    endif()
    get_target_property(_sources tst_settings_ui SOURCES)
    if(NOT _sources STREQUAL "qml/tst_settings_main.cpp")
        message(FATAL_ERROR "Unexpected Qt QuickTest runner sources: ${_sources}")
    endif()
    set(_source "${CMAKE_SOURCE_DIR}/tests/qml/tst_settings_main.cpp")
    file(READ "${_source}" _text)
    set(_includes "#include <QtQuickTest>")
    set(_slot "    void qmlEngineAvailable(QQmlEngine *engine)")
    foreach(_anchor IN ITEMS _includes _slot)
        string(FIND "${_text}" "${${_anchor}}" _position)
        if(_position EQUAL -1)
            message(FATAL_ERROR "Qt QuickTest overlay anchor missing: ${${_anchor}}")
        endif()
    endforeach()
    string(REPLACE "${_includes}" "${_includes}\n#include <QFont>\n#include <QFontDatabase>\n#include <QGuiApplication>" _text "${_text}")
    set(_font_slot [=[
    void applicationAvailable()
    {
        if (QGuiApplication::platformName() != QStringLiteral("offscreen"))
            return;
        const auto family = QStringLiteral("Helvetica");
        if (!QFontDatabase::families().contains(family))
            qFatal("macOS QuickTest requires Helvetica in the offscreen font database");
        QGuiApplication::setFont(QFont(family, 9));
    }
]=])
    string(REPLACE "${_slot}" "${_font_slot}\n${_slot}" _text "${_text}")
    set(_generated "${CMAKE_BINARY_DIR}/release-qa/tst_settings_main.cpp")
    file(WRITE "${_generated}" "${_text}")
    set_property(TARGET tst_settings_ui PROPERTY SOURCES "${_generated}")
    message(STATUS "macOS Qt QuickTest offscreen font: Helvetica (test runner only)")
endfunction()

if(APPLE AND BUILD_TESTING AND CMAKE_PROJECT_NAME STREQUAL "FireSystem")
    cmake_language(DEFER CALL _firesystem_macos_offscreen_test_font)
endif()
