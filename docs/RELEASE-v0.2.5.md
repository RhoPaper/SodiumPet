# SodiumPet v0.2.5

## 这个版本改了什么

- **修复多音乐文件夹下歌词不显示**：`pet:music:lyric` 改用与播放一致的路径解析，单/多文件夹都能读 `.lrc`
- **修复部分模型「爆 think」**：忽略 `reasoning_content`，实时剥离 `<think>` 等标签；用户输入里的特殊 token 也会被过滤
- **新增推理强度设置**：设置 → AI → 推理强度（不发送 / 低 / 中 / 高），对应请求里的 `reasoning_effort`，可减少思考耗时
- **超时/错误提示**：请求超时、HTTP 4xx/5xx 会直接在小钠气泡里说明原因

## 下载

- **Windows 安装版**：`SodiumPet-0.2.5-setup.exe`
- **Windows 绿色版**：`SodiumPet-0.2.5-win64.zip`
- **Gitee**：仅安装版分卷 `setup.7z.001/.002`（保留最近 3 个版本）
