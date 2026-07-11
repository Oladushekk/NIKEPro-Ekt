import { useState } from 'react'
import type { CalendarEvent } from '../types'
import { uid } from '../storage'
import { toISODate } from '../claude'

interface Props {
  events: CalendarEvent[]
  onChange: (events: CalendarEvent[]) => void
}

function fullDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function Schedule({ events, onChange }: Props) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => toISODate(new Date()))
  const [time, setTime] = useState('12:00')

  const add = () => {
    const trimmed = title.trim()
    if (!trimmed || !date || !time) return
    onChange([...events, { id: uid(), title: trimmed, date, time, source: 'manual' }])
    setTitle('')
  }

  const groups = [...new Set(events.map((e) => e.date))].sort()

  return (
    <div>
      <form
        className="event-form"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Что за событие?"
          aria-label="Название события"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Дата"
        />
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          aria-label="Время"
        />
        <button className="btn" type="submit">
          Добавить событие
        </button>
      </form>

      {events.length === 0 ? (
        <div className="panel empty">
          Расписание пока пустое.
          <div className="hint">Добавьте первое событие с датой и временем.</div>
        </div>
      ) : (
        groups.map((g) => (
          <div className="date-group" key={g}>
            <h4>{fullDate(g)}</h4>
            <div className="panel">
              {events
                .filter((e) => e.date === g)
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((e) => (
                  <div className="event-row" key={e.id}>
                    <span className="time">{e.time}</span>
                    <span className="title">{e.title}</span>
                    {e.source === 'graph' && <span className="badge">из плана</span>}
                    <button
                      className="x-btn"
                      onClick={() => onChange(events.filter((x) => x.id !== e.id))}
                      aria-label={`Удалить: ${e.title}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
