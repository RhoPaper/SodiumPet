#!/usr/bin/env bash
set -euo pipefail
DEST="${SODIUM_PET_INSTALL_DIR:-$HOME/.local/share/sodiumpet}"
rm -f "$HOME/.local/bin/sodiumpet" "$HOME/.local/share/applications/sodiumpet.desktop"
rm -rf "$HOME/.config/quickshell/sodiumpet"
echo "已移除启动器与 Quickshell 配置；数据目录保留：$DEST"
