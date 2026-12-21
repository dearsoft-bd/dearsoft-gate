#!/usr/bin/env python3
"""Windows standalone executable entrypoint for DearSoft-Gate."""

from __future__ import annotations

import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from dearsoft_gate.cli import (
    _config_file,
    _gateway_script,
    check_health,
    cmd_app,
    load_config,
    main as cli_main,
    save_config,
)
from dearsoft_gate.gateway import enforce_permanent_fix, main as gateway_main


def _start_windows_gateway(cfg: dict) -> None:
    if check_health(cfg["port"]) is not None:
        return
    if getattr(sys, "frozen", False):
        cmd = [sys.executable, "--gateway-daemon"]
    else:
        cmd = [sys.executable, str(_gateway_script())]
    env = os.environ.copy()
    env["DEARSOFT_GATE_CONFIG"] = str(_config_file())
    flags = 0x08000000 | 0x00000008  # CREATE_NO_WINDOW | DETACHED_PROCESS
    subprocess.Popen(
        cmd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        stdin=subprocess.DEVNULL,
        creationflags=flags if sys.platform == "win32" else 0,
        env=env,
    )
    for _ in range(20):
        if check_health(cfg["port"]) is not None:
            return
        time.sleep(0.25)


def main() -> int:
    if "--gateway-daemon" in sys.argv:
        gateway_main()
        return 0

    if len(sys.argv) > 1:
        return cli_main(sys.argv[1:])

    cfg = load_config()
    save_config(cfg)
    enforce_permanent_fix(cfg, clean_oauth=True)
    _start_windows_gateway(cfg)
    # Add Startup shortcut on Windows for auto-start
    if sys.platform == "win32":
        try:
            startup = Path(os.environ.get("APPDATA", "")) / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup"
            if startup.exists():
                bat = startup / "DearSoftGate.bat"
                bat.write_text(f'@echo off\r\nstart "" /min "{sys.executable}" --gateway-daemon\r\n', encoding="ascii")
        except Exception:
            pass
    return cmd_app(None)


if __name__ == "__main__":
    raise SystemExit(main())
