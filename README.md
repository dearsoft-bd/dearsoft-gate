# DearSoft-Gate

**Standalone Local AI Gateway & Permanent Auto-Fixer for Gemini CLI, Codex CLI, and Claude Code — zero CC-Switch required.**

## Features
- **Single Unified Gateway (`http://127.0.0.1:8088`):**
  - **Gemini CLI** (`/v1beta/models`, `:generateContent`, `:streamGenerateContent`, `:countTokens`)
  - **Codex CLI** (`/v1/models`, `/v1/chat/completions`, `/v1/responses`)
  - **Claude Code** (`/v1/messages`, `/v1/messages/count_tokens`)
- **No CC-Switch Required:** Pure Python 3.10+ stdlib daemon/systemd service.
- **Retry + Auto-Fallback:** Retries Primary (`https://api.dearsoft.bd`, `dearsoft-ai`) and automatically fails over to Fallback (`http://127.0.0.1:8082`, `qwen3-4b-instruct`) on error/timeout, then auto-recovers when Primary is back.
- **Permanent Self-Heal:** Enforces `~/.gemini/.env`, `~/.gemini/settings.json` (preserving `dearsoft-skills` MCP), `~/.codex/config.toml` + `auth.json`, `~/.claude/settings.json`, and removes stale Google OAuth files (`oauth_creds.json`, `google_accounts.json`).
- **Control Center UI (`dearsoft-gate app` or `http://127.0.0.1:8088/ui`):** Manual edit for Primary & Fallback URL, API Key, Model, Timeout, Retries, and live Test buttons for Gemini, Codex, and Claude.

## Quick Install
- **Ubuntu / Debian:**
  ```bash
  sudo dpkg -i dearsoft-gate_2.0.0_all.deb
  ```
- **Portable Linux:**
  ```bash
  tar -xzf dearsoft-gate-2.0.0.tar.gz && cd dearsoft-gate-2.0.0 && bash install.sh
  ```
- **Windows:** Extract `.zip` and double-click `windows\Start-DearSoft-Gate.bat`.
- **VS Code Extension:** Install `dearsoft-gate-vscode-2.0.0.vsix`.

## CLI Commands
```bash
dearsoft-gate setup     # Configure Gemini, Codex & Claude + start gateway
dearsoft-gate fix       # Permanent fix + test all 3 routes
dearsoft-gate test      # Test all (or: test gemini | codex | claude)
dearsoft-gate status    # Show gateway health & telemetry
dearsoft-gate app       # Open Control Center desktop window
dearsoft-gate uninstall # Stop & remove background service
```
