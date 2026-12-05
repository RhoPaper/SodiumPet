# SodiumPet Linux · Quickshell v0.1.0

首个 Linux/Quickshell 分支版本：桌宠从 Electron 窗口变成真正的 Quickshell（Wayland layer-shell）组件，其余界面保持普通软件窗口。

## 亮点

- **桌宠 = Quickshell 组件**：透明、置顶、可拖拽、可点击穿透，不依赖 XWayland。
- **行为对齐原版**：拖动、单击摸头（心情/好感、点头、点击台词）、右键菜单、气泡、遇水/自定义事件倒计时、心情表情、缩放、主题、置顶开关。
- **其余窗口不变**：菜单、面板、资料库、音乐、编辑器、聊天记录等仍是 Electron 窗口，可平铺、最小化、切工作区。
- **内置小钠烘焙动画**：72 帧 / 12 秒待机循环（含眨眼）+ 5 套心情 + 点头/摇头；CPU 占用低，无需在 QML 内跑 Live2D。
- **自动回退**：导入其他 Live2D 皮肤时自动切换回 Electron 透明桌宠窗口，保证可用。
- **一键安装**：自带 AppImage、安装脚本、桌面项和 Quickshell 配置。

## 安装

```bash
tar -xzf SodiumPet-Linux-Quickshell-0.1.0-x86_64.tar.gz
cd SodiumPet-Linux-Quickshell-0.1.0
bash install.sh
sodiumpet
```

依赖：Quickshell 0.2+；推荐 Hyprland（菜单贴边定位使用其 IPC）。

## 已知边界

- Quickshell 模式仅内置小钠皮肤；其他皮肤回退到 Electron 桌宠。
- 视线跟随（eyeFollow）在 Quickshell 模式暂未实现。
- 菜单/输入条定位使用 Hyprland 0.57 Lua dispatcher；其他合成器交给合成器摆放。
- 多显示器为后续版本范围。

## 校验

见发布页附带的 `SHA256SUMS`。
