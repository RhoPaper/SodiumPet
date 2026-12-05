#!/usr/bin/env bash
# 组装 Linux/Quickshell 发布压缩包（需要已构建 release/SodiumPet-<version>.AppImage）
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VERSION="$(node -p "require('$ROOT/package.json').version")"
NAME="SodiumPet-Linux-Quickshell-$VERSION-x86_64"
OUT="$ROOT/release/$NAME"
APPIMAGE="$ROOT/release/SodiumPet-$VERSION.AppImage"

if [[ ! -f "$APPIMAGE" ]]; then
  echo "缺少 $APPIMAGE，请先运行 npx electron-builder --linux AppImage --x64" >&2
  exit 1
fi

rm -rf "$OUT" "$OUT.tar.gz"
mkdir -p "$OUT/assets" "$OUT/docs"
cp "$APPIMAGE" "$OUT/SodiumPet.AppImage"
cp -rf "$ROOT/src/quickshell" "$OUT/quickshell"
cp -rf "$ROOT/assets/quickshell" "$OUT/assets/quickshell"
cp "$ROOT/scripts/linux-quickshell/run.sh" "$OUT/run.sh"
cp "$ROOT/scripts/linux-quickshell/install.sh" "$OUT/install.sh"
cp "$ROOT/scripts/linux-quickshell/uninstall.sh" "$OUT/uninstall.sh"
chmod +x "$OUT/run.sh" "$OUT/install.sh" "$OUT/uninstall.sh" "$OUT/SodiumPet.AppImage"
cp "$ROOT/README.md" "$OUT/README.md"
cp "$ROOT/assets/icon.png" "$OUT/icon.png" 2>/dev/null || true
cp "$ROOT/docs/QUICKSHELL.md" "$OUT/docs/QUICKSHELL.md"
cp -rf "$ROOT/docs/images" "$OUT/docs/images"
cp "$ROOT/LICENSE" "$OUT/LICENSE" 2>/dev/null || true
cp "$ROOT/NOTICE" "$OUT/NOTICE" 2>/dev/null || true
cp "$ROOT/docs/小钠人设.md" "$OUT/docs/小钠人设.md" 2>/dev/null || true

cat > "$OUT/README-安装.txt" <<'TXT'
小钠 · Linux Quickshell 分支
================================

1. 安装依赖：Quickshell 0.2+（Arch: quickshell-git / AUR，或发行版包）
2. 解压后运行：bash install.sh
3. 启动：sodiumpet

不想安装也可以直接：
  SODIUM_PET_ASSETS="$PWD/assets" ./SodiumPet.AppImage --appimage-extract-and-run
然后在另一个终端：
  SODIUM_PET_ASSETS="$PWD/assets" qs -p "$PWD/quickshell"

详细说明见 docs/QUICKSHELL.md。
TXT

tar -czf "$OUT.tar.gz" -C "$ROOT/release" "$NAME"
echo "已生成 $OUT.tar.gz"
du -h "$OUT.tar.gz"
