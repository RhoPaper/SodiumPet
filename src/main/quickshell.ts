/**
 * Quickshell 桌宠桥。
 *
 * Linux/Quickshell 模式下，桌宠表面由 `qs` 渲染；Electron 只保留托盘、菜单、
 * 面板等普通窗口。两者通过 $XDG_RUNTIME_DIR 下的 Unix socket 交换换行分隔的
 * JSON：主进程推送状态/气泡，QML 回传摸头、右键、拖动后的位置。
 */
import * as fs from 'node:fs'
import * as net from 'node:net'
import * as os from 'node:os'
import * as path from 'node:path'

export type QsMessage = Record<string, unknown> & { t?: string }

export class QsBridge {
  private server: net.Server | null = null
  private sockets = new Set<net.Socket>()
  private buffers = new Map<net.Socket, string>()
  readonly socketPath: string

  onMessage: ((msg: QsMessage) => void) | null = null
  onConnect: (() => void) | null = null

  constructor(socketPath?: string) {
    const base = process.env.XDG_RUNTIME_DIR || path.join(os.tmpdir(), `sodiumpet-${process.getuid?.() ?? 'user'}`)
    this.socketPath =
      socketPath ||
      process.env.SODIUM_PET_QS_SOCK ||
      path.join(base, 'sodiumpet', 'quickshell.sock')
  }

  get connected(): boolean {
    return this.sockets.size > 0
  }

  async start(): Promise<void> {
    const dir = path.dirname(this.socketPath)
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    try {
      fs.chmodSync(dir, 0o700)
    } catch {
      /* 忽略 */
    }
    try {
      fs.unlinkSync(this.socketPath)
    } catch {
      /* 不存在 */
    }
    await new Promise<void>((resolve, reject) => {
      const server = net.createServer((socket) => this.accept(socket))
      server.once('error', reject)
      server.listen(this.socketPath, () => {
        try {
          fs.chmodSync(this.socketPath, 0o600)
        } catch {
          /* 忽略 */
        }
        this.server = server
        resolve()
      })
    })
    console.log('[quickshell] 桥接已启动', this.socketPath)
  }

  private accept(socket: net.Socket): void {
    socket.setEncoding('utf8')
    this.sockets.add(socket)
    this.buffers.set(socket, '')
    console.log('[quickshell] 桌宠已连接')
    socket.on('data', (chunk: string) => {
      let buf = (this.buffers.get(socket) || '') + chunk
      let idx = buf.indexOf('\n')
      while (idx >= 0) {
        const line = buf.slice(0, idx).trim()
        buf = buf.slice(idx + 1)
        if (line) this.dispatch(line)
        idx = buf.indexOf('\n')
      }
      // 防止异常客户端撑爆内存
      this.buffers.set(socket, buf.length > 1_000_000 ? '' : buf)
    })
    const drop = (): void => {
      if (this.sockets.delete(socket)) console.log('[quickshell] 桌宠已断开')
      this.buffers.delete(socket)
    }
    socket.on('close', drop)
    socket.on('error', drop)
    this.onConnect?.()
  }

  private dispatch(line: string): void {
    try {
      const msg = JSON.parse(line) as QsMessage
      if (msg && typeof msg === 'object') this.onMessage?.(msg)
    } catch (err) {
      console.warn('[quickshell] 无法解析消息', err)
    }
  }

  send(msg: QsMessage): void {
    if (!this.sockets.size) return
    const line = JSON.stringify(msg) + '\n'
    for (const socket of this.sockets) {
      if (socket.destroyed) {
        this.sockets.delete(socket)
        this.buffers.delete(socket)
        continue
      }
      socket.write(line)
    }
  }

  stop(): void {
    for (const socket of this.sockets) socket.destroy()
    this.sockets.clear()
    this.buffers.clear()
    this.server?.close()
    this.server = null
    try {
      fs.unlinkSync(this.socketPath)
    } catch {
      /* 忽略 */
    }
  }
}
