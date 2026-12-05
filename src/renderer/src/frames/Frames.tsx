/**
 * Quickshell 桌宠帧生成器（离线素材流水线）。
 *
 * 这个视图只在 `PET_FRAMES_DIR` / `npm run frames` 时被隐藏窗口加载：
 * 它把 Live2D 模型按固定步长烘焙成透明 PNG 图集，供 QML 桌宠逐帧播放。
 * 普通运行不会加载它。
 */
import { useEffect } from 'react'
import type { SkinManifest } from '../../../shared/types'

const DESIGN_W = 200
const DESIGN_H = 470
const FRAME_W = DESIGN_W
const FRAME_H = DESIGN_H

type AtlasSpec = {
  name: string
  mood?: string
  motion?: string
  frames: number
  fps: number
  /** 帧序号 -> 闭眼开合（0 闭 1 开） */
  blinks?: Record<number, number>
  /** 视线方向，-1..1 */
  gazeX?: number
  gazeY?: number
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

function loadScriptOnce(src: string): Promise<void> {
  const w = window as unknown as { Live2DCubismCore?: unknown }
  if (w.Live2DCubismCore) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.async = false
    el.onload = () => resolve()
    el.onerror = () => reject(new Error(`Cubism Core 加载失败：${src}`))
    document.head.appendChild(el)
  })
}

/** 与 Live2DAdapter 完全一致的校准布局 */
function layout(model: any, skin: SkinManifest, width: number, height: number): void {
  const cal = skin.avatar.calibration as
    | (NonNullable<SkinManifest['avatar']['calibration']> & { v?: number })
    | undefined
  if (cal && cal.refHeight > 0) {
    const scale = cal.scale * (height / cal.refHeight)
    model.scale.set(scale)
    model.x = width / 2 - cal.centerX * scale
    model.y = height - cal.bottom * scale
  } else {
    const scale = (height * (skin.avatar.scale ?? 1)) / (model.internalModel.originalHeight || 1)
    model.scale.set(scale)
    model.x = width / 2 - ((model.internalModel.originalWidth || 1) / 2) * scale
    model.y = height - (model.internalModel.originalHeight || 1) * scale
  }
}

function makeAtlas(ctx: CanvasRenderingContext2D, frames: HTMLCanvasElement[], cols: number): void {
  frames.forEach((frame, i) => {
    const x = (i % cols) * FRAME_W
    const y = Math.floor(i / cols) * FRAME_H
    ctx.drawImage(frame, x, y)
  })
}

async function boot(): Promise<void> {
  const root = document.getElementById('root')!
  root.style.cssText = `width:${FRAME_W}px;height:${FRAME_H}px;background:transparent;overflow:hidden`
  const params = new URLSearchParams(window.location.search)
  const skinId = params.get('skin') || 'xiaona'
  const baseUrl = `pet://skins/${skinId}/`

  await loadScriptOnce('pet://lib/live2dcubismcore.min.js')
  const PIXI = await import('pixi.js')
  const { Live2DModel } = await import('pixi-live2d-display/cubism4')
  ;(Live2DModel as any).registerTicker(PIXI.Ticker)

  const res = await fetch(`${baseUrl}skin.json`)
  if (!res.ok) throw new Error(`skin.json HTTP ${res.status}`)
  const skin = (await res.json()) as SkinManifest

  const app = new PIXI.Application({
    width: FRAME_W,
    height: FRAME_H,
    backgroundAlpha: 0,
    antialias: true,
    resolution: 1,
    autoStart: false,
    preserveDrawingBuffer: true
  })
  const host = document.createElement('div')
  host.style.cssText = `width:${FRAME_W}px;height:${FRAME_H}px`
  host.appendChild(app.view as unknown as HTMLCanvasElement)
  root.appendChild(host)

  const model = await Live2DModel.from(`${baseUrl}${skin.avatar.entry}`, { autoInteract: false })
  model.autoUpdate = false
  model.anchor.set(0, 0)
  app.stage.addChild(model)
  layout(model, skin, FRAME_W, FRAME_H)

  // 自己控制眨眼，避免与自动眨眼叠加
  try {
    model.internalModel.eyeBlink = undefined
  } catch {
    /* 忽略 */
  }

  const rt = PIXI.RenderTexture.create({ width: FRAME_W, height: FRAME_H })
  const atlasCanvas = document.createElement('canvas')

  function renderToCanvas(): HTMLCanvasElement {
    app.renderer.render(app.stage, { renderTexture: rt, clear: true })
    return app.renderer.extract.canvas(rt) as HTMLCanvasElement
  }

  function sleep(ms: number): Promise<void> {
    return new Promise((r) => window.setTimeout(r, ms))
  }

  function step(seconds: number, steps = 3): void {
    for (let i = 0; i < steps; i++) model.update(seconds / steps)
  }

  async function renderAtlas(spec: AtlasSpec): Promise<AtlasResult> {
    const frames: HTMLCanvasElement[] = []
    const cols = spec.frames <= 80 ? spec.frames : 10
    const rows = Math.ceil(spec.frames / cols)
    atlasCanvas.width = cols * FRAME_W
    atlasCanvas.height = rows * FRAME_H
    const ctx = atlasCanvas.getContext('2d')!
    ctx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height)

    // 切表情：先让它淡入到位
    try {
      const target = spec.mood && spec.mood !== 'neutral' ? (skin.expressions?.[spec.mood] ?? spec.mood) : null
      if (target) await model.expression(target)
      else model.internalModel.motionManager.expressionManager?.resetExpression()
    } catch (e) {
      console.warn('[frames] expression failed', e)
      /* 没有该表情就保持当前 */
    }
    step(1 / 30, 30)

    try {
      model.internalModel.motionManager.stopAllMotions()
    } catch {
      /* 忽略 */
    }
    if (spec.motion) {
      try {
        void model.motion(spec.motion, 0, 3)
      } catch {
        /* 无此动作 */
      }
    }

    for (let f = 0; f < spec.frames; f++) {
      step(1 / spec.fps, 3)
      const core = model.internalModel.coreModel
      if (spec.blinks && spec.blinks[f] !== undefined) {
        const v = spec.blinks[f]
        try {
          core.setParameterValueById('ParamEyeLOpen', v)
          core.setParameterValueById('ParamEyeROpen', v)
        } catch {
          /* 忽略 */
        }
      }
      if (spec.gazeX !== undefined || spec.gazeY !== undefined) {
        try {
          model.focus(spec.gazeX ?? 0, spec.gazeY ?? 0)
        } catch {
          /* 忽略 */
        }
      }
      frames.push(renderToCanvas())
      if (f % 20 === 0) await sleep(0)
    }
    makeAtlas(ctx, frames, cols)
    const png = atlasCanvas.toDataURL('image/png')
    return {
      name: spec.name,
      png,
      frameWidth: FRAME_W,
      frameHeight: FRAME_H,
      frames: spec.frames,
      fps: spec.fps,
      cols,
      rows
    }
  }

  ;(window as any).__frames = { renderAtlas, ready: true }
}

const api = {
  ready: false as boolean,
  root: null as HTMLElement | null
}

export default function Frames(): React.ReactElement {
  useEffect(() => {
    void boot().catch((err) => {
      console.error('[frames]', err)
      ;(window as any).__framesError = String(err?.stack || err)
    })
  }, [])
  void api
  return <div id="root" />
}
