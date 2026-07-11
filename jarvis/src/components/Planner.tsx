import { useRef, useState } from 'react'
import type { CalendarEvent, Goal } from '../types'
import { uid } from '../storage'
import { toISODate } from '../claude'

interface Props {
  goals: Goal[]
  onChange: (goals: Goal[]) => void
  onAddEvent: (event: CalendarEvent) => void
}

interface DragState {
  goalId: string
  stepId: string | null
  offsetX: number
  offsetY: number
}

const NODE_W = 170
const NODE_H = 60

export default function Planner({ goals, onChange, onAddEvent }: Props) {
  const [title, setTitle] = useState('')
  const [schedulingStep, setSchedulingStep] = useState<{ goalId: string; stepId: string } | null>(null)
  const [schedDate, setSchedDate] = useState(() => toISODate(new Date()))
  const [schedTime, setSchedTime] = useState('12:00')
  const dragRef = useRef<DragState | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const addGoal = () => {
    const trimmed = title.trim()
    if (!trimmed) return
    const n = goals.length
    onChange([
      ...goals,
      { id: uid(), title: trimmed, x: 60 + (n % 3) * 220, y: 40 + Math.floor(n / 3) * 180, steps: [] },
    ])
    setTitle('')
  }

  const addStep = (goalId: string) => {
    const text = window.prompt('Опишите шаг простыми словами:')
    if (!text || !text.trim()) return
    onChange(
      goals.map((g) => {
        if (g.id !== goalId) return g
        const k = g.steps.length
        return {
          ...g,
          steps: [
            ...g.steps,
            {
              id: uid(),
              text: text.trim(),
              done: false,
              scheduled: false,
              x: g.x + 40 + (k % 2) * 190,
              y: g.y + 110 + Math.floor(k / 2) * 90,
            },
          ],
        }
      }),
    )
  }

  const startDrag = (e: React.PointerEvent, goalId: string, stepId: string | null) => {
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('input')) return
    const wrap = wrapRef.current
    if (!wrap) return
    const rect = wrap.getBoundingClientRect()
    const goal = goals.find((g) => g.id === goalId)
    if (!goal) return
    const node = stepId ? goal.steps.find((s) => s.id === stepId) : goal
    if (!node) return
    dragRef.current = {
      goalId,
      stepId,
      offsetX: e.clientX - rect.left - node.x,
      offsetY: e.clientY - rect.top - node.y,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const moveDrag = (e: React.PointerEvent) => {
    const drag = dragRef.current
    const wrap = wrapRef.current
    if (!drag || !wrap) return
    const rect = wrap.getBoundingClientRect()
    const x = Math.max(0, Math.min(rect.width - NODE_W, e.clientX - rect.left - drag.offsetX))
    const y = Math.max(0, Math.min(rect.height - NODE_H, e.clientY - rect.top - drag.offsetY))
    onChange(
      goals.map((g) => {
        if (g.id !== drag.goalId) return g
        if (drag.stepId === null) return { ...g, x, y }
        return {
          ...g,
          steps: g.steps.map((s) => (s.id === drag.stepId ? { ...s, x, y } : s)),
        }
      }),
    )
  }

  const endDrag = () => {
    dragRef.current = null
  }

  const scheduleStep = () => {
    if (!schedulingStep) return
    const goal = goals.find((g) => g.id === schedulingStep.goalId)
    const step = goal?.steps.find((s) => s.id === schedulingStep.stepId)
    if (!goal || !step) return
    onAddEvent({
      id: uid(),
      title: `${step.text} (${goal.title})`,
      date: schedDate,
      time: schedTime,
      source: 'graph',
    })
    onChange(
      goals.map((g) =>
        g.id === goal.id
          ? { ...g, steps: g.steps.map((s) => (s.id === step.id ? { ...s, scheduled: true } : s)) }
          : g,
      ),
    )
    setSchedulingStep(null)
  }

  const schedStepData = schedulingStep
    ? goals.find((g) => g.id === schedulingStep.goalId)?.steps.find((s) => s.id === schedulingStep.stepId)
    : null

  return (
    <div>
      <form
        className="goal-form"
        onSubmit={(e) => {
          e.preventDefault()
          addGoal()
        }}
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Большая цель, например: подготовить отчёт"
          aria-label="Новая цель"
        />
        <button className="btn" type="submit">
          Добавить цель
        </button>
      </form>

      <div className="canvas-wrap" ref={wrapRef}>
        {goals.length === 0 && (
          <div className="empty" style={{ paddingTop: 120 }}>
            Здесь появится карта ваших планов.
            <div className="hint">Добавьте цель, затем разбейте её на шаги кнопкой «+ шаг».</div>
          </div>
        )}

        <svg aria-hidden="true">
          {goals.flatMap((g) =>
            g.steps.map((s) => (
              <line
                key={s.id}
                x1={g.x + NODE_W / 2}
                y1={g.y + NODE_H / 2}
                x2={s.x + NODE_W / 2}
                y2={s.y + NODE_H / 2}
              />
            )),
          )}
        </svg>

        <div className="canvas-inner">
          {goals.map((g) => (
            <div key={g.id}>
              <div
                className="node goal"
                style={{ left: g.x, top: g.y }}
                onPointerDown={(e) => startDrag(e, g.id, null)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
              >
                <div className="node-title">{g.title}</div>
                <div className="node-actions">
                  <button className="small-btn" onClick={() => addStep(g.id)}>
                    + шаг
                  </button>
                  <button
                    className="small-btn muted"
                    onClick={() => {
                      if (window.confirm(`Удалить цель «${g.title}» вместе с шагами?`)) {
                        onChange(goals.filter((x) => x.id !== g.id))
                      }
                    }}
                  >
                    удалить
                  </button>
                </div>
              </div>

              {g.steps.map((s) => (
                <div
                  key={s.id}
                  className={`node step${s.done ? ' done-step' : ''}`}
                  style={{ left: s.x, top: s.y }}
                  onPointerDown={(e) => startDrag(e, g.id, s.id)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                >
                  <div className="node-title">
                    <label style={{ display: 'flex', gap: 6, alignItems: 'baseline', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={() =>
                          onChange(
                            goals.map((gg) =>
                              gg.id === g.id
                                ? {
                                    ...gg,
                                    steps: gg.steps.map((ss) =>
                                      ss.id === s.id ? { ...ss, done: !ss.done } : ss,
                                    ),
                                  }
                                : gg,
                            ),
                          )
                        }
                        aria-label={`Готово: ${s.text}`}
                      />
                      <span>{s.text}</span>
                    </label>
                  </div>
                  <div className="node-actions">
                    {s.scheduled ? (
                      <span className="badge">в расписании</span>
                    ) : (
                      <button
                        className="small-btn"
                        onClick={() => setSchedulingStep({ goalId: g.id, stepId: s.id })}
                      >
                        в расписание
                      </button>
                    )}
                    <button
                      className="small-btn muted"
                      onClick={() =>
                        onChange(
                          goals.map((gg) =>
                            gg.id === g.id
                              ? { ...gg, steps: gg.steps.filter((ss) => ss.id !== s.id) }
                              : gg,
                          ),
                        )
                      }
                    >
                      удалить
                    </button>
                  </div>

                  {schedulingStep?.stepId === s.id && schedStepData && (
                    <div
                      className="schedule-pop"
                      style={{ left: 0, top: '100%' }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <input
                        type="date"
                        value={schedDate}
                        onChange={(e) => setSchedDate(e.target.value)}
                        aria-label="Дата шага"
                      />
                      <input
                        type="time"
                        value={schedTime}
                        onChange={(e) => setSchedTime(e.target.value)}
                        aria-label="Время шага"
                      />
                      <button className="btn" onClick={scheduleStep}>
                        Запланировать
                      </button>
                      <button className="btn ghost" onClick={() => setSchedulingStep(null)}>
                        Отмена
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
