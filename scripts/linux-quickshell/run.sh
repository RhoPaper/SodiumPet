#!/usr/bin/env bash
# 小钠 · Linux Quickshell 启动器
# 桌宠表面由 qs 渲染；托盘、菜单、面板等仍是普通 Electron 窗口。
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "$HERE/../../package.json" && -d "$HERE/../../src/quickshell" ]]; then
  ROOT="$(cd "$HERE/../.." && pwd)"
else
  ROOT="$HERE"
fi
DATA_HOME="${SODIUM_PET_HOME:-$HOME/.local/share/sodiumpet}"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/sodiumpet"
RUNTIME_DIR="${XDG_RUNTIME_DIR:-/tmp}"
SOCK="${SODIUM_PET_QS_SOCK:-$RUNTIME_DIR/sodiumpet/quickshell.sock}"
QS_BIN="${QS_BIN:-$(command -v qs || command -v quickshell || true)}"

mkdir -p "$DATA_HOME" "$STATE_DIR" "$RUNTIME_DIR/sodiumpet"

QML_DIR="$ROOT/quickshell"
if [[ ! -f "$QML_DIR/shell.qml" ]]; then
  QML_DIR="$ROOT/src/quickshell"
fi
if [[ ! -f "$QML_DIR/shell.qml" ]]; then
  echo "找不到 Quickshell 配置（quickshell/shell.qml 或 src/quickshell/shell.qml）" >&2
  exit 1
fi
if [[ -z "$QS_BIN" ]]; then
  echo "找不到 qs / quickshell。请先安装 Quickshell。" >&2
  exit 1
fi

export SODIUM_PET_QS=1
export SODIUM_PET_QS_SOCK="$SOCK"
export SODIUM_PET_HOME="$DATA_HOME"
export SODIUM_PET_ASSETS="${SODIUM_PET_ASSETS:-$ROOT/assets}"

ELECTRON_ARGS=("$ROOT")
if [[ -x "$ROOT/SodiumPet.AppImage" ]]; then
  ELECTRON="$ROOT/SodiumPet.AppImage"
  ELECTRON_ARGS=()
elif [[ -x "$ROOT/node_modules/electron/dist/electron" ]]; then
  ELECTRON="$ROOT/node_modules/electron/dist/electron"
elif command -v sodiumpet-electron >/dev/null 2>&1; then
  ELECTRON="$(command -v sodiumpet-electron)"
  ELECTRON_ARGS=()
else
  echo "找不到 Electron 运行时（node_modules/electron 或 SodiumPet.AppImage）" >&2
  exit 1
fi

LOG="$STATE_DIR/electron.log"
: > "$LOG"
start_electron() {
  "$ELECTRON" "${ELECTRON_ARGS[@]}" "$@" >>"$LOG" 2>&1 &
  EPID=$!
}

# 多数发行版可以直接跑；沙箱不可用时自动回退一次
start_electron
for _ in $(seq 1 10); do
  kill -0 "$EPID" 2>/dev/null || break
  sleep 0.2
done
if ! kill -0 "$EPID" 2>/dev/null; then
  if grep -qiE "sandbox|SUID|namespace" "$LOG"; then
    echo "[sodiumpet] 沙箱不可用，使用 --no-sandbox 重试" >&2
    start_electron --no-sandbox
  fi
fi

cleanup() {
  kill "$EPID" 2>/dev/null || true
  wait "$EPID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

for _ in $(seq 1 100); do
  [[ -S "$SOCK" ]] && break
  if ! kill -0 "$EPID" 2>/dev/null; then
    echo "Electron 启动失败，日志：$LOG" >&2
    tail -20 "$LOG" >&2 || true
    exit 1
  fi
  sleep 0.15
done
if [[ ! -S "$SOCK" ]]; then
  echo "等待桌宠桥超时，日志：$LOG" >&2
  exit 1
fi

echo "[sodiumpet] 桌宠桥：$SOCK"
echo "[sodiumpet] 启动 Quickshell：$QML_DIR"
"$QS_BIN" -p "$QML_DIR"
