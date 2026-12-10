"""Run with Python 3 to rebuild the single-file, offline review copy."""

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
HELP = ROOT.parent / "help"


def read_asset(name):
    return (ROOT / name).read_text(encoding="utf-8")


def build():
    source = read_asset("index.html")
    manuals = {
        page.relative_to(HELP).as_posix(): page.read_text(encoding="utf-8")
        for page in sorted(HELP.glob("*/*.html"))
    }
    if not manuals:
        raise FileNotFoundError(f"No offline manuals found in {HELP}")
    data = json.dumps(manuals, ensure_ascii=False).replace("<", r"\u003c")
    source = source.replace(
        '<script src="service.js">',
        f'<script id="embedded-manuals" type="application/json">{data}</script>\n'
        '  <script src="service.js">',
    )
    source = re.sub(
        r'<link rel="stylesheet" href="([^"]+)">',
        lambda match: "<style>\n" + read_asset(match[1]) + "\n</style>",
        source,
    )
    source = re.sub(
        r'<script src="([^"]+)"></script>',
        lambda match: "<script>\n" + read_asset(match[1]) + "\n</script>",
        source,
    )
    output = ROOT / "FireSystem.html"
    output.write_text(source, encoding="utf-8")
    print(f"{output.name}: {output.stat().st_size:,} bytes, {len(manuals)} manual pages")


if __name__ == "__main__":
    build()
