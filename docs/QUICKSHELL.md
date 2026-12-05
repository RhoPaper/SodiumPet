# 小钠 · Linux Quickshell 分支

把桌宠窗口做成 **Quickshell 组件**的 Linux 版本：桌宠是 Wayland layer-shell 表面，由 `qs` 直接渲染；托盘、右键菜单、面板、资料库、音乐、编辑器等仍然是普通 Electron 窗口。

![桌宠](images/quickshell-pet.png)

## 为什么这样做

原版是 Electron 的一个整体：桌宠、气泡、菜单、面板全是 Chromium 窗口。Wayland 下客户端不能自己给普通顶层窗口定位，透明置顶行为也依赖合成器，所以桌宠/气泡/菜单容易各跑各的。

这个分支把「桌宠 + 气泡」交给 Quickshell（layer-shell 原生支持置顶/点击穿透/跨工作区），其余窗口继续用 Electron 的成熟界面：

```
┌────────────────────────────┐
│ Quickshell（qs）            │
│  PanelWindow 440×640        │
│   ├─ 桌宠逐帧动画           │
│   ├─ 气泡 / 提示 / 事件     │
│   └─ 拖动 / 摸头 / 右键     │
└──────────▲─────────────────┘
           │ Unix socket，换行 JSON
┌──────────┴─────────────────┐
│ Electron 主进程             │
│   ├─ 存档 / 经济 / 任务     │
│   ├─ 托盘 / 快捷键          │
│   └─ 菜单 / 面板 / 设置 ... │
└────────────────────────────┘
```

桌宠素材是把内置 Live2D 模型离线烘焙成透明图集（72 帧 / 12 秒循环，含眨眼；另有 happy/sad/angry/surprised 四套表情和点头/摇头动作），所以运行时不需要在 QML 里跑 Live2D，CPU 占用很低。生成脚本为 `npm run frames`。

## 环境要求

- Linux Wayland 会话（Hyprland 推荐；其他合成器也能显示桌宠，但菜单跟随依赖 Hyprland IPC）
- [Quickshell](https://quickshell.org/) 0.2+
- 发布包已自带 Electron，不需要单独安装 Node.js

## 安装

下载 `SodiumPet-Linux-Quickshell-0.1.0-x86_64.tar.gz`，解压后：

```bash
tar -xzf SodiumPet-Linux-Quickshell-0.1.0-x86_64.tar.gz
cd SodiumPet-Linux-Quickshell-0.1.0
bash install.sh
```

安装脚本会：

- 把 AppImage、QML、桌宠素材放到 `~/.local/share/sodiumpet`
- 把 QML 复制到 `~/.config/quickshell/sodiumpet`
- 生成 `~/.local/bin/sodiumpet` 和桌面项

启动：

```bash
sodiumpet
```

首次启动会在 `~/.local/share/sodiumpet` 生成存档；也可以用 `SODIUM_PET_HOME` 指定数据目录。

## 使用

- **拖动**：按住桌宠拖到任意位置（拖动期间临时扩大输入区域）
- **单击**：摸头，心情 +4、好感度 +1，播放点头动作和点击台词
- **右键**：在桌宠左侧弹出菜单（原生 Electron 窗口）
- **气泡**：点击、定时台词、AI 流式回复都会显示在桌宠上方
- **事件**：遇水/自定义事件会在头顶显示倒计时，点掉即可处理
- **置顶 / 鼠标穿透 / 缩放 / 主题**：面板 → 设置 → 图形；置顶切换会重建 layer-shell 表面
- **菜单 / 面板 / 资料库 / 音乐 / 编辑器**：和原版一样作为普通软件窗口打开，可以平铺、最小化、切换工作区

![菜单](images/quickshell-menu.png)

![面板](images/quickshell-panel.png)

## 开发

```bash
npm install
npm run build
npm run start:qs        # 开发模式：Electron + qs
```

单独调试 QML：

```bash
SODIUM_PET_ASSETS="$PWD/assets" SODIUM_PET_QS_SOCK=/tmp/nonexistent.sock \
  qs -p src/quickshell
```

重新烘焙桌宠图集（需要 Electron 能启动）：

```bash
npm run frames
# 可选：PET_FRAMES_COUNT=72 PET_FRAMES_FPS=6
```

产物在 `assets/quickshell/pet/`，QML 使用横向图集 + `AnimatedSprite`。

## 已知边界

- Quickshell 桌宠目前内置「小钠」皮肤；切换到导入的 Live2D 皮肤时会自动回退到 Electron 透明桌宠窗口，保证还能用，但不是 Quickshell 组件。
- 视线跟随（`eyeFollow`）在 Quickshell 模式下未实现（预烘焙帧的固有限制）；原版 Electron 桌宠仍保留该功能。
- 菜单/输入条的贴边定位使用 Hyprland 0.57 的 Lua dispatcher；非 Hyprland 合成器会把它们当普通窗口交给合成器摆放。
- 桌宠多显示器支持为首版范围外（默认主屏右下角，拖动后可跨屏但菜单定位按当前屏幕计算）。
- 桌宠动画为 6fps 预烘焙（12 秒循环），静态观感与原版 Live2D 一致，快速动作（点头/摇头）为 10fps。

## 许可

沿用上游 MIT 许可与署名。原项目：<https://github.com/Tian-XiaRi/SodiumPet>
