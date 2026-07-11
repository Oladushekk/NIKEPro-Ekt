import type { AppState } from '../types'
import { toISODate } from '../claude'

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Доброе утро'
  if (hour >= 12 && hour < 18) return 'Добрый день'
  if (hour >= 18 && hour < 23) return 'Добрый вечер'
  return 'Доброй ночи'
}

function ProgressRing({ value }: { value: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={`Прогресс ${value}%`}>
      <circle cx="52" cy="52" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
      <circle
        cx="52"
        cy="52"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        transform="rotate(-90 52 52)"
        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
      />
    </svg>
  )
}

export default function Overview({ state }: { state: AppState }) {
  const now = new Date()
  const today = toISODate(now)
  const tasks = state.dailyTasks[today] ?? []
  const doneCount = tasks.filter((t) => t.done).length
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0

  const nowTime = now.toTimeString().slice(0, 5)
  const upcoming = state.events
    .filter((e) => e.date > today || (e.date === today && e.time >= nowTime))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 3)

  const activeGoals = state.goals.filter((g) => g.steps.length === 0 || g.steps.some((s) => !s.done))
  const stepsLeft = state.goals.reduce(
    (sum, g) => sum + g.steps.filter((s) => !s.done).length,
    0,
  )

  return (
    <div className="overview">
      <div className="greeting">
        {greeting(now.getHours())}
        {state.settings.userName ? `, ${state.settings.userName}` : ''}.
        <small>Вот как выглядит ваш день.</small>
      </div>

      <div className="panel">
        <h3 className="section-title">Сегодня</h3>
        <div className="ring-wrap">
          <ProgressRing value={pct} />
          <div>
            <div className="ring-value mono">{pct}%</div>
            <div className="ring-label">
              {tasks.length
                ? `${doneCount} из ${tasks.length} задач готово`
                : 'Задач пока нет'}
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3 className="section-title">Цели</h3>
        <div className="stat-row">
          <span>Активные цели</span>
          <span className="stat-num">{activeGoals.length}</span>
        </div>
        <div className="stat-row">
          <span>Шагов осталось</span>
          <span className="stat-num">{stepsLeft}</span>
        </div>
      </div>

      <div className="panel" style={{ gridColumn: '1 / -1' }}>
        <h3 className="section-title">Ближайшие события</h3>
        {upcoming.length === 0 ? (
          <div className="empty">
            Расписание свободно.
            <div className="hint">Добавьте событие на вкладке «Расписание».</div>
          </div>
        ) : (
          upcoming.map((e) => (
            <div className="mini-event" key={e.id}>
              <span className="when">
                {formatDate(e.date)} · {e.time}
              </span>
              <span>{e.title}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
}
