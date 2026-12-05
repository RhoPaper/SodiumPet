#!/usr/bin/env bash
# 安装到 ~/.local/share/sodiumpet，并注册命令 / 桌面项。不会删除存档。
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "$HERE/../../package.json" && -d "$HERE/../../src/quickshell" ]]; then
  ROOT="$(cd "$HERE/../.." && pwd)"
else
  ROOT="$HERE"
fi
DEST="${SODIUM_PET_INSTALL_DIR:-$HOME/.local/share/sodiumpet}"
BIN="$HOME/.local/bin"
APPS="$HOME/.local/share/applications"
QS_CONFIG="$HOME/.config/quickshell/sodiumpet"

mkdir -p "$DEST" "$BIN" "$APPS" "$QS_CONFIG"

# 发布包：SodiumPet.AppImage + quickshell/ + assets/quickshell
# 开发目录：直接用仓库里的 out/ 和 node_modules
if [[ -f "$ROOT/SodiumPet.AppImage" ]]; then
  cp -f "$ROOT/SodiumPet.AppImage" "$DEST/SodiumPet.AppImage"
  chmod +x "$DEST/SodiumPet.AppImage"
  cp -rf "$ROOT/quickshell" "$DEST/quickshell"
  mkdir -p "$DEST/assets"
  cp -rf "$ROOT/assets/quickshell" "$DEST/assets/quickshell"
else
  # 开发安装：写一个指向当前仓库的启动器
  cat > "$DEST/run-dev.sh" <<RUN
#!/usr/bin/env bash
exec bash "$ROOT/scripts/linux-quickshell/run.sh" "\$@"
RUN
  chmod +x "$DEST/run-dev.sh"
fi

RUN_SRC="$ROOT/scripts/linux-quickshell/run.sh"
if [[ -f "$ROOT/run.sh" ]]; then RUN_SRC="$ROOT/run.sh"; fi
cp -f "$RUN_SRC" "$DEST/run.sh"
chmod +x "$DEST/run.sh"
QML_SRC="$ROOT/src/quickshell"
if [[ -f "$ROOT/quickshell/shell.qml" ]]; then QML_SRC="$ROOT/quickshell"; fi
cp -f "$QML_SRC/shell.qml" "$QS_CONFIG/shell.qml"
cp -f "$QML_SRC/PetWindow.qml" "$QS_CONFIG/PetWindow.qml"

cat > "$BIN/sodiumpet" <<RUN
#!/usr/bin/env bash
if [[ -x "$DEST/SodiumPet.AppImage" ]]; then
  exec bash "$DEST/run.sh" "\$@"
else
  exec bash "$DEST/run-dev.sh" "\$@"
fi
RUN
chmod +x "$BIN/sodiumpet"

ICON="$DEST/icon.png"
if [[ -f "$ROOT/assets/icon.png" ]]; then
  cp -f "$ROOT/assets/icon.png" "$ICON"
elif [[ -f "$ROOT/icon.png" ]]; then
  cp -f "$ROOT/icon.png" "$ICON"
elif [[ -f "$ROOT/assets/stickers/1.0.png" ]]; then
  cp -f "$ROOT/assets/stickers/1.0.png" "$ICON"
fi

cat > "$APPS/sodiumpet.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=SodiumPet
Name[zh_CN]=小钠桌宠
Comment=Quickshell Live2D desktop pet
Exec=$BIN/sodiumpet
Icon=$ICON
Terminal=false
Categories=Utility;Entertainment;
DESK

echo "已安装："
echo "  启动命令：$BIN/sodiumpet"
echo "  Quickshell 配置：$QS_CONFIG（也复制到 $DEST/quickshell）"
echo "  数据目录：${SODIUM_PET_HOME:-$HOME/.local/share/sodiumpet}"
echo
echo "如果 $BIN 不在 PATH 中，请把 $BIN 加入 PATH。"
