# SodiumPet v0.1.9

> 小钠 · 化学元素拟人 Live2D 桌宠
> GitHub：<https://github.com/Tian-XiaRi/SodiumPet> · Gitee 镜像：<https://gitee.com/TianXiaRi/sodium-pet>

## 这个版本改了什么

**安全修复（感谢 #6 / #7）**
- 修复 `mediaStore.removeFile` / `KnowledgeBase.remove` / `removePhoto` 的**任意文件删除**漏洞（路径穿越）
- 修复 `files:open`、`kb:add` 的 `startsWith` 前缀绕过（同级同前缀目录不再放行）
- `file:drop` 落盘文件名清洗（Windows 非法字符 / CON 等保留名）
- `pet://` 协议按 host 限定扩展名：用户可写目录不再提供 `.js/.html`
- 所有 IPC 增加发送方校验，窗口统一硬化（禁新窗口、禁外部导航、拒权限申请）

**体积**
- `app.asar` 从 8.15 MB 压到 **1.45 MB**（不再重复打包 node_modules，assets 只走 extraResources）
- 解压体积约 372 MB → **366 MB**

**测试**
- 新增 `npm run test:path`（26 项）、`npm run test:ipc`（14 项）

## 下载

- **Windows**：`SodiumPet-0.1.9-win64.zip`
- **Gitee**：`SodiumPet-0.1.9-win64.7z.001` + `.002`

> 请解压到普通用户目录（桌面 / D 盘），不要放在受管或沙箱目录。
