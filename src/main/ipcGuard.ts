/**
 * IPC 来源校验层
 *
 * 项目原有 83 个 ipcMain.handle / on 全部没有 sender 校验。
 * 虽然当前 renderer 只能加载本地 file://，但一旦出现以下任一情况，
 * 未校验的 IPC 就等于把主进程的 fs 能力交给页面：
 *   - 皮肤/MOD 目录里被放入恶意 HTML（pet://skins/<id>/x.html）
 *   - 未来加入外部链接预览、内嵌网页
 *   - preload 暴露给 renderer 的 API 被 XSS 调用
 *
 * 本模块做两件事：
 *   1. guardedHandle / guardedOn：来源白名单 + 主 frame 校验
 *   2. hardenWindow：禁新窗口、禁外部导航、禁 webview、拒绝权限申请
 */
import { BrowserWindow, type IpcMainInvokeEvent, type IpcMainEvent } from 'electron'

/** 允许发起 IPC 的 URL 前缀（应用自身资源） */
const ALLOWED_PREFIXES = ['file://', 'app://']

/** 已注册的受信 webContents id */
const trusted = new Set<number>()

export function trustContents(wc: Electron.WebContents): void {
  trusted.add(wc.id)
  wc.once('destroyed', () => trusted.delete(wc.id))
}

export function untrustContents(wc: Electron.WebContents): void {
  trusted.delete(wc.id)
}

function isTrustedEvent(event: IpcMainInvokeEvent | IpcMainEvent): boolean {
  const wc = event.sender
  if (!wc || wc.isDestroyed()) return false

  // 必须是本进程创建并登记过的 webContents
  if (!trusted.has(wc.id)) return false

  // 必须是主 frame 发起，拒绝 iframe / 子 frame
  const frame = event.senderFrame
  if (frame && frame !== wc.mainFrame) return false

  // 页面 URL 必须在白名单前缀内
  const url = frame?.url ?? wc.getURL()
  if (!url) return false
  if (!ALLOWED_PREFIXES.some((p) => url.startsWith(p))) return false

  return true
}

/** 包装 ipcMain.handle：来源不可信则抛错，不执行任何逻辑 */
export function guardedHandle(
  ipcMain: Electron.IpcMain,
  channel: string,
  handler: (event: IpcMainInvokeEvent, ...args: any[]) => any
): void {
  ipcMain.handle(channel, async (event, ...args) => {
    if (!isTrustedEvent(event)) {
      console.warn('[ipc] 拒绝不可信来源', channel)
      throw new Error('IPC_FORBIDDEN')
    }
    return handler(event, ...args)
  })
}

/** 包装 ipcMain.on：来源不可信则直接丢弃 */
export function guardedOn(
  ipcMain: Electron.IpcMain,
  channel: string,
  handler: (event: IpcMainEvent, ...args: any[]) => void
): void {
  ipcMain.on(channel, (event, ...args) => {
    if (!isTrustedEvent(event)) {
      console.warn('[ipc] 丢弃不可信来源', channel)
      return
    }
    handler(event, ...args)
  })
}

/**
 * 统一窗口安全策略。在每处 `xxx = new BrowserWindow({...})` 之后调用：
 *   - 登记为受信 webContents（否则它发的 IPC 会被 guarded* 拒绝）
 *   - 禁止页面自己开新窗口
 *   - 只允许停留在 file:// 页面，阻止被导航到外部站点
 *   - 禁止挂载 <webview>
 *   - 拒绝一切权限申请（摄像头 / 麦克风 / 通知 / 地理位置 / 剪贴板读取等）
 */
export function hardenWindow(win: BrowserWindow): void {
  const wc = win.webContents
  trustContents(wc)

  wc.setWindowOpenHandler(() => ({ action: 'deny' }))

  wc.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) e.preventDefault()
  })

  wc.on('will-attach-webview', (e) => e.preventDefault())

  wc.session.setPermissionRequestHandler((_w, _p, cb) => cb(false))
  wc.session.setPermissionCheckHandler(() => false)
}
