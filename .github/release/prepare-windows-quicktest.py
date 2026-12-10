#!/usr/bin/env python3
"""Give historical QtTest subprocesses a real report file in Windows CI.

Only edit generated CTest registration and copies of its Python wrappers.
Keep original assertions and timeouts. In the cold-project author test,
construct the same evidence paths through the existing cross-platform helper.
"""
import argparse
import re
import shutil
from pathlib import Path

WRAPPERS = ("test_cold_projects.py", "test_scenario_cold_restart.py",
            "test_handoff_gui.py", "test_input_migration_gui.py")


# The Qt author writes UTF-8 project/handoff JSON regardless of the runner's
# ANSI code page. Preserve historical commits; adapt only their test copies.
UTF8_FIXTURE_READS = {
    "test_scenario_cold_restart.py": ("books[0].read_text()",),
    "test_handoff_gui.py": (
        "file.read_text()",
        '(out / "without-cases.fshandoff").read_text()',
        '(out / "reader-classic-project.json").read_text()',
    ),
}

def rewrite(text: str, name: str) -> str:
    output, count = re.subn(r'"-o", "-,txt"', '"-o", f"{log.with_suffix(\'.qtest.txt\')},txt"', text)
    if count != 1:
        raise ValueError(f"{name}: expected exactly one QtTest output option, got {count}")
    line = re.compile(r'^( {8})(text|data)\s*=\s*log\.read_text\(encoding="utf-8",\s*errors="replace"\)$', re.M)

    def collect(match: re.Match) -> str:
        i, data = match.groups()
        return (
            f"{i}report = log.with_suffix('.qtest.txt')\n"
            f"{i}transport = log.read_text(encoding='utf-8')\n"
            f"{i}if not report.is_file():\n"
            f"{i}    raise RuntimeError(f'QtTest report missing, exit={{code}}; captured output:\\n{{transport}}')\n"
            f"{i}{data} = f'QtTest child exit={{code}}\\n' + report.read_text(encoding='utf-8') + '\\n' + transport"
        )

    output, count = line.subn(collect, output)
    if count != 1:
        raise ValueError(f"{name}: expected exactly one QtTest readback, got {count}")
    for old in UTF8_FIXTURE_READS.get(name, ()):
        explicit = old[:-1] + "encoding='utf-8')"
        if output.count(old) + output.count(explicit) != 1:
            raise ValueError(f"{name}: UTF-8 fixture read changed: {old}")
        output = output.replace(old, explicit)
    compile(output, name, "exec")
    if any(text.count(x) != output.count(x) for x in ("if code", "QWARN", "FAIL!", "PASS ", "timeout=120")):
        raise ValueError(f"{name}: a test gate changed")
    return output


def prepare(source: Path, build: Path) -> int:
    reg = build / "tests" / "CTestTestfile.cmake"
    original = reg.read_text(encoding="utf-8")
    changed = original
    output = build / "release-qa"
    copies = {}
    for name in WRAPPERS:
        test = source / "tests" / name
        path = f'"{test.as_posix()}"'
        if not test.exists():
            if path in original:
                raise ValueError(f"{name}: registered wrapper does not exist")
            continue
        if original.count(path) != 1:
            raise ValueError(f"{name}: expected exactly one CTest registration")
        copies[name] = rewrite(test.read_text(encoding="utf-8"), name)
        changed = changed.replace(path, f'"{(output / name).as_posix()}"')
    if "test_cold_projects.py" not in copies:
        raise ValueError("Missing cold-project author wrapper")
    wrapper = copies["test_cold_projects.py"]
    original_input = "str(tests/qml)"
    author_input = 'str(Path(__file__).with_name("author-qml") if stage == "author" else tests/qml)'
    if wrapper.count(original_input) != 1:
        raise ValueError("Expected a single author/reader input directory")
    copies["test_cold_projects.py"] = wrapper.replace(original_input, author_input)
    compile(copies["test_cold_projects.py"], "test_cold_projects.py", "exec")

    qml = source / "tests" / "qml"
    author = (qml / "tst_settings_ui.qml").read_text(encoding="utf-8")
    for old, new in (
        ('"file://"+evidence+"/mutation-"+a[0]+".json"',
         'SettingsTestFactory.evidenceFile("mutation-"+a[0]+".json")'),
        ('"file://"+evidence+"/"+template.id+".json"',
         'SettingsTestFactory.evidenceFile(template.id+".json")'),
    ):
        if author.count(old) != 1:
            raise ValueError(f"Expected one POSIX-only evidence URL: {old}")
        author = author.replace(old, new)

    output.mkdir(parents=True, exist_ok=True)
    generated_qml = output / "author-qml"
    shutil.copytree(qml, generated_qml, dirs_exist_ok=True)
    (generated_qml / "tst_settings_ui.qml").write_text(author, encoding="utf-8")
    for name, text in copies.items():
        (output / name).write_text(text, encoding="utf-8")
    reg.write_text(changed, encoding="utf-8")
    return len(copies)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("build", type=Path)
    args = parser.parse_args()
    print(f"QtTest report-file transport prepared for {prepare(args.source.resolve(), args.build.resolve())} wrappers")
