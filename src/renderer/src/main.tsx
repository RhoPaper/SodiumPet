import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Panel from './panel/Panel'
import Bubble from './bubble/Bubble'
import Menu from './menu/Menu'
import ChatBar from './chat/ChatBar'
import Storage from './storage/Storage'
import Detail from './detail/Detail'
import Editor from './editor/Editor'
import Music from './music/Music'
import ChatLog from './chatlog/ChatLog'
import Lyric from './lyric/Lyric'
import Frames from './frames/Frames'
import { applyCatalog } from '../../shared/catalog'
import { ITEMS, JOBS } from '../../shared/petState'
import { mergeCatalog, type ModFile } from '../../shared/mod'
import './style.css'

const view = new URLSearchParams(window.location.search).get('view')
document.body.dataset.view = view ?? 'pet'

function pick(): React.ReactElement {
  if (view === 'panel') return <Panel />
  if (view === 'bubble') return <Bubble />
  if (view === 'menu') return <Menu />
  if (view === 'chat') return <ChatBar />
  if (view === 'storage') return <Storage />
  if (view === 'detail') return <Detail />
  if (view === 'editor') return <Editor />
  if (view === 'music') return <Music />
  if (view === 'chatlog') return <ChatLog />
  if (view === 'lyric') return <Lyric />
  if (view === 'frames') return <Frames />
  return <App />
}

async function boot(): Promise<void> {
  try {
    const r = await fetch('pet://data/catalog.json')
    if (r.ok) applyCatalog(await r.json())
  } catch {
    /* 没有自定义目录就用内置数据 */
  }
  // MOD：叠加在 catalog 之后
  try {
    const mods: string[] = (await window.pet?.getMods?.()) ?? []
    let base = {
      items: ITEMS.map((x) => ({ ...x })),
      jobs: JOBS.map((x) => ({ ...x }))
    }
    for (const f of mods) {
      try {
        const res = await fetch('pet://data/mods/' + encodeURIComponent(f))
        if (!res.ok) continue
        const mod = (await res.json()) as ModFile
        base = mergeCatalog(base, mod)
      } catch {
        /* 单个 mod 失败不影响启动 */
      }
    }
    ITEMS.length = 0
    for (const it of base.items) ITEMS.push(it)
    JOBS.length = 0
    for (const j of base.jobs) JOBS.push(j)
  } catch {
    /* 忽略 */
  }
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>{pick()}</React.StrictMode>
  )
}

void boot()
