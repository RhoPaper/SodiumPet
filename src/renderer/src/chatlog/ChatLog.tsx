import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { LlmConfig } from '../../../shared/llm'

type Msg = { role: 'user' | 'assistant'; text: string; at: number }

const box: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  background: '#0d1017',
  color: '#e8eef7',
  fontFamily: 'system-ui, "Microsoft YaHei", sans-serif'
}

export default function ChatLog(): React.JSX.Element {
  const [list, setList] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [llm, setLlm] = useState<LlmConfig | null>(null)
  const [showParams, setShowParams] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const reload = async (): Promise<void> => {
    const l = (await api()?.getChatHistory()) ?? []
    setList(l)
  }

  useEffect(() => {
    void reload()
    void api()?.getLlm().then(setLlm)
  }, [])

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight
  }, [list])

  const send = async (): Promise<void> => {
    const t = text.trim()
    if (!t || busy) return
    setText('')
    setBusy(true)
    try {
      await api()?.chat(t)
    } finally {
      setBusy(false)
      await reload()
    }
  }

  const saveParams = async (): Promise<void> => {
    if (!llm) return
    const dirty = llm.apiKey.length > 0 && !llm.apiKey.includes('****')
    const patch: Partial<LlmConfig> = {
      baseUrl: llm.baseUrl,
      model: llm.model,
      temperature: llm.temperature,
      reasoningEffort: llm.reasoningEffort ?? '',
      enabled: llm.enabled
    }
    if (dirty) patch.apiKey = llm.apiKey
    const next = await api()?.setLlm(patch)
    if (next) setLlm(next)
  }

  return (
    <div style={box}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderBottom: '1px solid #232b3a' }}>
        <b style={{ flex: 1 }}>和小钠聊天</b>
        <button className="mini" onClick={() => setShowParams((v) => !v)}>
          参数
        </button>
        <button
          className="mini"
          onClick={() => {
            void api()?.clearChatHistory().then(() => reload())
          }}
        >
          清空
        </button>
        <button className="icon-btn" onClick={() => window.close()} title="关闭">
          ✕
        </button>
      </div>

      {showParams && llm && (
        <div style={{ padding: 12, borderBottom: '1px solid #232b3a', display: 'grid', gap: 8 }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ width: 64 }}>模型</span>
            <input className="text-input" value={llm.model} onChange={(e) => setLlm({ ...llm, model: e.target.value })} />
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ width: 64 }}>温度</span>
            <input
              type="range"
              min={0.2}
              max={1.4}
              step={0.05}
              value={llm.temperature}
              onChange={(e) => setLlm({ ...llm, temperature: Number(e.target.value) })}
            />
            <b>{llm.temperature.toFixed(2)}</b>
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ width: 64 }}>推理强度</span>
            <select
              className="text-input"
              value={llm.reasoningEffort ?? ''}
              onChange={(e) => setLlm({ ...llm, reasoningEffort: e.target.value as '' | 'low' | 'medium' | 'high' })}
            >
              <option value="">不发送</option>
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </label>
          <button className="mini" onClick={() => void saveParams()}>
            保存参数
          </button>
        </div>
      )}

      <div ref={boxRef} style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.length === 0 && (
          <div style={{ opacity: 0.6, fontSize: 13 }}>还没有聊天记录。下面输入一句话开始吧～</div>
        )}
        {list.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '82%',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              padding: '8px 10px',
              borderRadius: 10,
              lineHeight: 1.5,
              fontSize: 14,
              background: m.role === 'user' ? '#2a3b57' : '#1a2231'
            }}
          >
            {m.text}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #232b3a' }}>
        <textarea
          className="text-input"
          style={{ flex: 1, height: 46, resize: 'none' }}
          value={text}
          placeholder={busy ? '小钠思考中…' : '和小钠说点什么（Enter 发送，Shift+Enter 换行）'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send()
            }
          }}
        />
        <button className="mini" disabled={busy || !text.trim()} onClick={() => void send()}>
          发送
        </button>
      </div>
    </div>
  )
}
