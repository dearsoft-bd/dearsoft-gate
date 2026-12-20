#!/usr/bin/env python3
"""Package dearsoft-gate vscode-extension into a .vsix archive."""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = ROOT.parent
DIST = PROJECT_ROOT / "dist"
DIST.mkdir(parents=True, exist_ok=True)
VSIX_PATH = DIST / "dearsoft-gate-vscode-3.0.0.vsix"

CONTENT_TYPES = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json"/>
  <Default Extension=".js" ContentType="application/javascript"/>
  <Default Extension=".py" ContentType="text/x-python"/>
  <Default Extension=".png" ContentType="image/png"/>
  <Default Extension=".svg" ContentType="image/svg+xml"/>
  <Default Extension=".vsixmanifest" ContentType="text/xml"/>
</Types>
"""

MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="dearsoft-gate-vscode" Version="3.0.0" Publisher="dearsoft" />
    <DisplayName>DearSoft-Gate (Gemini, Codex &amp; Claude)</DisplayName>
    <Description xml:space="preserve">Standalone CC-Switch replacement inside VS Code: configure, auto-fix, fallback, and run Gemini, Codex, and Claude CLIs with local API.</Description>
    <Categories>Other,Machine Learning</Categories>
    <Icon>extension/media/icon.png</Icon>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" Version="[1.80.0,)" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
  </Assets>
</PackageManifest>
"""


def main() -> None:
    py_dest = ROOT / "python" / "dearsoft_gate"
    if py_dest.exists():
        shutil.rmtree(py_dest)
    py_dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(
        PROJECT_ROOT / "dearsoft_gate",
        py_dest,
        ignore=shutil.ignore_patterns("__pycache__", "*.pyc"),
    )

    with zipfile.ZipFile(VSIX_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", CONTENT_TYPES)
        zf.writestr("extension.vsixmanifest", MANIFEST)
        for p in sorted(ROOT.rglob("*")):
            if p.is_dir() or p.name == "build_vsix.py" or "__pycache__" in p.parts:
                continue
            rel = p.relative_to(ROOT)
            zf.write(p, f"extension/{rel.as_posix()}")

    print(f"Built {VSIX_PATH} ({VSIX_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
