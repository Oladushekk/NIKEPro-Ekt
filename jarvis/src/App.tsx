import { useEffect, useRef, useState } from 'react'
import type { AppState, CalendarEvent, DailyTask, Goal, Settings } from './types'
import { clearState, loadState, saveState, uid } from './storage'
import { toISODate, type ToolActions } from './claude'
import Header from './components/Header'
import Overview from './components/Overview'
import Today from './components/Today'
import Schedule from './components/Schedule'
import Planner from './components/Planner'
import Assistant from './components/Assistant'
import SettingsModal from './components/SettingsModal'

const TABS = [
  { id: 'overview', label: 'Обзор' },
  { id: 'today', label: 'Сегодня' },
  { id: 'schedule', label: 'Расписание' },
  { id: 'planner', label: 'Планы' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [tab, setTab] = useState<TabId>('overview')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)

  // Актуальное состояние для инструментов ассистента (замыкания живут дольше рендера)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme
  }, [state.settings.theme])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        setAssistantOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const setEvents = (events: CalendarEvent[]) => setState((s) => ({ ...s, events }))
  const setGoals = (goals: Goal[]) => setState((s) => ({ ...s, goals }))
  const setDayTasks = (date: string, tasks: DailyTask[]) =>
    setState((s) => ({ ...s, dailyTasks: { ...s.dailyTasks, [date]: tasks } }))
  const setSettings = (settings: Settings) => setState((s) => ({ ...s, settings }))

  // --- Инструменты, которые ассистент вызывает через tool use ---
  const toolActions: ToolActions = {
    addEvent: (title, date, time) => {
      if (!title || !date || !time) return 'Ошибка: нужны название, дата и время.'
      setState((s) => ({
        ...s,
        events: [...s.events, { id: uid(), title, date, time, source: 'manual' }],
      }))
      return `Событие «${title}» добавлено на ${date} ${time}.`
    },
    addTask: (text, date) => {
      if (!text) return 'Ошибка: нужен текст задачи.'
      const d = date || toISODate(new Date())
      setState((s) => ({
        ...s,
        dailyTasks: {
          ...s.dailyTasks,
          [d]: [...(s.dailyTasks[d] ?? []), { id: uid(), text, done: false }],
        },
      }))
      return `Задача «${text}» добавлена на ${d}.`
    },
    listSchedule: () => {
      const events = [...stateRef.current.events].sort((a, b) =>
        (a.date + a.time).localeCompare(b.date + b.time),
      )
      if (events.length === 0) return 'Расписание пустое.'
      return events.map((e) => `${e.date} ${e.time} — ${e.title}`).join('\n')
    },
    completeTask: (taskText, date) => {
      const d = date || toISODate(new Date())
      const tasks = stateRef.current.dailyTasks[d] ?? []
      const needle = (taskText || '').toLowerCase()
      const target = tasks.find((t) => t.text.toLowerCase().includes(needle))
      if (!target) return `Задача «${taskText}» на ${d} не найдена.`
      setState((s) => ({
        ...s,
        dailyTasks: {
          ...s.dailyTasks,
          [d]: (s.dailyTasks[d] ?? []).map((t) =>
            t.id === target.id ? { ...t, done: true } : t,
          ),
        },
      }))
      return `Задача «${target.text}» отмечена выполненной.`
    },
  }

  return (
    <div className="app">
      <Header
        assistantName={state.settings.assistantName}
        theme={state.settings.theme}
        onToggleTheme={() =>
          setSettings({
            ...state.settings,
            theme: state.settings.theme === 'light' ? 'dark' : 'light',
          })
        }
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <nav className="tabs" aria-label="Разделы">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && <Overview state={state} />}
      {tab === 'today' && <Today tasksByDate={state.dailyTasks} onChange={setDayTasks} />}
      {tab === 'schedule' && <Schedule events={state.events} onChange={setEvents} />}
      {tab === 'planner' && (
        <Planner
          goals={state.goals}
          onChange={setGoals}
          onAddEvent={(event) => setEvents([...state.events, event])}
        />
      )}

      <Assistant
        state={state}
        actions={toolActions}
        open={assistantOpen}
        onToggle={() => setAssistantOpen((v) => !v)}
      />

      {settingsOpen && (
        <SettingsModal
          settings={state.settings}
          onSave={setSettings}
          onClearAll={() => {
            clearState()
            window.location.reload()
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
