/**
 * 把 Live2D 模型烘焙成 QML 桌宠用的透明图集。
 *
 * 仅由 `npm run frames`（设置 PET_FRAMES_DIR）触发；正常启动不会走到这里。
 * 输出：
 *   <dir>/idle-<mood>.png    12s 待机循环，含眨眼
 *   <dir>/motion-nod.png     点头
 *   <dir>/motion-shake.png   摇头
 *   <dir>/manifest.json
 */
import { BrowserWindow, app } from 'electron'
import * as fs from 'node:fs'
import * as path from 'node:path'

type AtlasSpec = {
  name: string
  mood?: string
  motion?: string
  frames: number
  fps: number
  blinks?: Record<number, number>
}

type AtlasResult = {
  name: string
  png: string
  frameWidth: number
  frameHeight: number
  frames: number
  fps: number
  cols: number
  rows: number
}

const MOODS = ['neutral', 'happy', 'sad', 'angry', 'surprised']

function blobBlinks(frames: number, fps: number): Record<number, number> {
  // 12 秒循环里眨两次，位置错开
  const at = [Math.round(frames * 0.28), Math.round(frames * 0.72)]
  const out: Record<number, number> = {}
  for (const start of at) {
    const seq = [1, 0.55, 0.08, 0, 0, 0.35, 0.85, 1]
    seq.forEach((v, i) => {
      const f = start + i
      if (f < frames) out[f] = v
    })
  }
  return out
}

async function waitReady(win: BrowserWindow): Promise<void> {
  const deadline = Date.now() + 90_000
  for (;;) {
    if (win.isDestroyed()) throw new Error('frames 窗口已关闭')
    const err = await win.webContents.executeJavaScript('window.__framesError || null').catch(() => null)
    if (err) throw new Error(String(err))
    const ok = await win.webContents.executeJavaScript('!!(window.__frames && window.__frames.ready)').catch(() => false)
    if (ok) return
    if (Date.now() > deadline) throw new Error('等待 __frames 就绪超时')
    await new Promise((r) => setTimeout(r, 150))
  }
}

export async function generatePetFrames(outDir: string): Promise<void> {
  fs.mkdirSync(outDir, { recursive: true })
  const win = new BrowserWindow({
    width: 200,
    height: 470,
    x: -3000,
    y: 0,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.webContents.on('console-message', (_e, _level, msg) => console.log('[frames/page]', msg))
  win.showInactive()
  await win.loadFile(path.join(__dirname, '../renderer/index.html'), {
    query: { view: 'frames', skin: process.env.PET_FRAMES_SKIN || 'xiaona' }
  })
  await waitReady(win)
  await new Promise((r) => setTimeout(r, 600))

  const fps = Number(process.env.PET_FRAMES_FPS || 8)
  const frames = Number(process.env.PET_FRAMES_COUNT || 96)
  const specs: AtlasSpec[] = []
  for (const mood of MOODS) {
    specs.push({
      name: `idle-${mood}`,
      mood,
      frames,
      fps,
      blinks: blobBlinks(frames, fps)
    })
  }
  specs.push({ name: 'motion-nod', motion: 'Nod', frames: 20, fps: 10 })
  specs.push({ name: 'motion-shake', motion: 'Shake', frames: 20, fps: 10 })

  const manifest: Record<string, Omit<AtlasResult, 'png'>> = {}
  for (const spec of specs) {
    console.log('[frames] 渲染', spec.name, `${spec.frames} 帧 @ ${spec.fps}fps`)
    const result = (await win.webContents.executeJavaScript(
      `window.__frames.renderAtlas(${JSON.stringify(spec)})`
    )) as AtlasResult
    const png = String(result.png).replace(/^data:image\/png;base64,/, '')
    const file = `${spec.name}.png`
    fs.writeFileSync(path.join(outDir, file), Buffer.from(png, 'base64'))
    const { png: _drop, ...meta } = result
    manifest[spec.name] = meta
    console.log('[frames] 写出', file, (fs.statSync(path.join(outDir, file)).size / 1024).toFixed(0) + 'KB')
  }
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ version: 1, skin: process.env.PET_FRAMES_SKIN || 'xiaona', frames: manifest }, null, 2)
  )
  if (!win.isDestroyed()) win.destroy()
  console.log('[frames] 完成 ->', outDir)
}

export function framesRequested(): boolean {
  return !!process.env.PET_FRAMES_DIR
}

export async function runFramesAndQuit(): Promise<void> {
  const dir = path.resolve(process.env.PET_FRAMES_DIR || 'assets/quickshell/pet')
  try {
    await generatePetFrames(dir)
    app.exit(0)
  } catch (err) {
    console.error('[frames] 失败', err)
    app.exit(1)
  }
}
