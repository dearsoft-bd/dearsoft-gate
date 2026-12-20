#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_HOME="$HOME/.local/share/dearsoft-gate"
BIN_DIR="$HOME/.local/bin"
DESKTOP_DIR="$HOME/.local/share/applications"
ICON_DIR="$HOME/.local/share/icons/hicolor/512x512/apps"

mkdir -p "$APP_HOME" "$BIN_DIR" "$DESKTOP_DIR" "$ICON_DIR"
rm -rf "$APP_HOME/dearsoft_gate"
cp -r "$SRC_DIR/dearsoft_gate" "$APP_HOME/"
[ -f "$SRC_DIR/assets/icon.png" ] && cp "$SRC_DIR/assets/icon.png" "$ICON_DIR/dearsoft-gate.png"

cat > "$BIN_DIR/dearsoft-gate" <<'EOF'
#!/usr/bin/env bash
PYTHONPATH="$HOME/.local/share/dearsoft-gate" exec python3 -m dearsoft_gate.cli "$@"
EOF
chmod +x "$BIN_DIR/dearsoft-gate"

cat > "$DESKTOP_DIR/dearsoft-gate.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=DearSoft-Gate
Comment=Standalone Local AI Gateway for Gemini, Codex & Claude (No CC-Switch)
Exec=$BIN_DIR/dearsoft-gate app
Icon=dearsoft-gate
Terminal=false
Categories=Development;Utility;
EOF

if ! echo ":$PATH:" | grep -q ":$BIN_DIR:"; then
  for rc in "$HOME/.bashrc" "$HOME/.zshrc"; do
    if [ -f "$rc" ] && ! grep -q '.local/bin' "$rc"; then
      printf '\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$rc"
    fi
  done
fi

"$BIN_DIR/dearsoft-gate" setup "$@"
