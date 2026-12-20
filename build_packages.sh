#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION="3.0.0"
PKG_NAME="dearsoft-gate"
DIST="$ROOT/dist"
BUILD="$ROOT/.build"

rm -rf "$DIST" "$BUILD"
mkdir -p "$DIST" "$BUILD"

PORTABLE_DIR="$BUILD/${PKG_NAME}-${VERSION}"
mkdir -p "$PORTABLE_DIR/windows" "$PORTABLE_DIR/assets"
cp -r "$ROOT/dearsoft_gate" "$PORTABLE_DIR/"
cp "$ROOT/assets/icon.png" "$ROOT/assets/icon.ico" "$PORTABLE_DIR/assets/"
cp "$ROOT/install.sh" "$ROOT/README.md" "$PORTABLE_DIR/"
cp "$ROOT/windows/install.ps1" "$ROOT/windows/Start-DearSoft-Gate.bat" "$PORTABLE_DIR/windows/"
chmod +x "$PORTABLE_DIR/install.sh"

tar -C "$BUILD" -czf "$DIST/${PKG_NAME}-${VERSION}.tar.gz" "${PKG_NAME}-${VERSION}"
(cd "$BUILD" && zip -rq "$DIST/${PKG_NAME}-${VERSION}.zip" "${PKG_NAME}-${VERSION}")

DEB_ROOT="$BUILD/deb"
mkdir -p "$DEB_ROOT/DEBIAN" "$DEB_ROOT/usr/lib/dearsoft-gate" "$DEB_ROOT/usr/bin" "$DEB_ROOT/usr/share/applications" "$DEB_ROOT/usr/share/icons/hicolor/512x512/apps"
cp -r "$ROOT/dearsoft_gate" "$DEB_ROOT/usr/lib/dearsoft-gate/"
cp "$ROOT/assets/icon.png" "$DEB_ROOT/usr/share/icons/hicolor/512x512/apps/dearsoft-gate.png"
chmod 0644 "$DEB_ROOT/usr/share/icons/hicolor/512x512/apps/dearsoft-gate.png"

cat > "$DEB_ROOT/usr/bin/dearsoft-gate" <<'EOF'
#!/usr/bin/env bash
PYTHONPATH="/usr/lib/dearsoft-gate" exec python3 -m dearsoft_gate.cli "$@"
EOF
chmod 0755 "$DEB_ROOT/usr/bin/dearsoft-gate"

cat > "$DEB_ROOT/usr/share/applications/dearsoft-gate.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=DearSoft-Gate
Comment=Standalone Local AI Gateway for Gemini, Codex & Claude (No CC-Switch)
Exec=/usr/bin/dearsoft-gate app
Icon=dearsoft-gate
Terminal=false
Categories=Development;Utility;
EOF
chmod 0644 "$DEB_ROOT/usr/share/applications/dearsoft-gate.desktop"

cat > "$DEB_ROOT/DEBIAN/control" <<EOF
Package: ${PKG_NAME}
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: all
Depends: python3 (>= 3.10)
Maintainer: DearSoft <founder@dearsoft.com.bd>
Description: Standalone Local AI Gateway for Gemini, Codex & Claude
 Configures Gemini CLI, Codex CLI, and Claude Code without CC-Switch,
 with auto-fallback, manual URL/API editing, and permanent self-heal.
EOF

cat > "$DEB_ROOT/DEBIAN/postinst" <<'EOF'
#!/usr/bin/env bash
set -e
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
  USER_UID=$(id -u "$SUDO_USER" 2>/dev/null || true)
  if [ -n "$USER_UID" ]; then
    su - "$SUDO_USER" -c "XDG_RUNTIME_DIR=/run/user/$USER_UID dearsoft-gate setup" || true
  fi
fi
EOF
chmod 0755 "$DEB_ROOT/DEBIAN/postinst"

dpkg-deb --build --root-owner-group "$DEB_ROOT" "$DIST/${PKG_NAME}_${VERSION}_all.deb"
rm -rf "$BUILD"
ls -lh "$DIST"
