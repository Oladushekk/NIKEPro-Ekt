import { useState } from 'react'
import type { DailyTask } from '../types'
import { uid } from '../storage'
import { toISODate } from '../claude'

interface Props {
  tasksByDate: Record<string, DailyTask[]>
  onChange: (date: string, tasks: DailyTask[]) => void
}

function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + days)
  return toISODate(dt)
}

function labelForDate(iso: string): string {
  const today = toISODate(new Date())
  const [y, m, d] = iso.split('-').map(Number)
  const label = new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  if (iso === today) return `Сегодня, ${label}`
  if (iso === shiftDate(today, 1)) return `Завтра, ${label}`
  if (iso === shiftDate(today, -1)) return `Вчера, ${label}`
  return label
}

export default function Today({ tasksByDate, onChange }: Props) {
  const [date, setDate] = useState(() => toISODate(new Date()))
  const [text, setText] = useState('')

  const tasks = tasksByDate[date] ?? []
  const done = tasks.filter((t) => t.done).length
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0

  const add = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    onChange(date, [...tasks, { id: uid(), text: trimmed, done: false }])
    setText('')
  }

  return (
    <div>
      <div className="day-nav">
        <button className="icon-btn" onClick={() => setDate(shiftDate(date, -1))} aria-label="Предыдущий день">
          ‹
        </button>
        <span className="date">{labelForDate(date)}</span>
        <button className="icon-btn" onClick={() => setDate(shiftDate(date, 1))} aria-label="Следующий день">
          ›
        </button>
      </div>

      <div className="panel">
        <div className="progress-line">
          <div className="progress-bar">
            <div style={{ width: `${pct}%` }} />
          </div>
          <span className="pct">
            {pct}% · {done}/{tasks.length}
          </span>
        </div>

        <form
          className="task-form"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Что нужно сделать?"
            aria-label="Новая задача"
          />
          <button className="btn" type="submit">
            Добавить задачу
          </button>
        </form>

        {tasks.length === 0 ? (
          <div className="empty">
            План на день пуст.
            <div className="hint">Запишите первую задачу — и день обретёт форму.</div>
          </div>
        ) : (
          tasks.map((t) => (
            <div className={`task${t.done ? ' done' : ''}`} key={t.id}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() =>
                  onChange(
                    date,
                    tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                  )
                }
                aria-label={`Готово: ${t.text}`}
              />
              <span className="text">{t.text}</span>
              <button
                className="x-btn"
                onClick={() => onChange(date, tasks.filter((x) => x.id !== t.id))}
                aria-label={`Удалить: ${t.text}`}
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
