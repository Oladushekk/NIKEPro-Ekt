import { useEffect, useRef, useState } from 'react'
import type { AppState, ChatMessage } from '../types'
import { sendToAssistant, type ToolActions } from '../claude'

interface Props {
  state: AppState
  actions: ToolActions
  open: boolean
  onToggle: () => void
}

export default function Assistant({ state, actions, open, onToggle }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const bodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight })
  }, [messages, busy])

  const send = async () => {
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    setError('')
    const history = messages
    setMessages([...history, { role: 'user', text }])
    setBusy(true)
    try {
      const reply = await sendToAssistant(state.settings.apiKey, history, text, state, actions)
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Что-то пошло не так.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        className="assistant-fab"
        onClick={onToggle}
        title={`${state.settings.assistantName} (Ctrl+J)`}
        aria-label="Открыть ассистента"
      >
        {open ? '✕' : '◈'}
      </button>

      {open && (
        <div className="assistant-panel" role="dialog" aria-label="Чат с ассистентом">
          <div className="assistant-head">
            <span>{state.settings.assistantName}</span>
            <span className="kbd">Ctrl+J</span>
          </div>
          <div className="assistant-body" ref={bodyRef}>
            {messages.length === 0 && !error && (
              <div className="empty">
                К вашим услугам.
                <div className="hint">
                  Попросите добавить событие или задачу — например, «встреча завтра в 15:00».
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                {m.text}
              </div>
            ))}
            {busy && <div className="typing">{state.settings.assistantName} думает…</div>}
            {error && <div className="msg error">{error}</div>}
          </div>
          <form
            className="assistant-input"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Напишите ассистенту…"
              aria-label="Сообщение ассистенту"
              disabled={busy}
            />
            <button className="btn" type="submit" disabled={busy}>
              Отправить
            </button>
          </form>
        </div>
      )}
    </>
  )
}
