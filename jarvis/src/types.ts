export type EventSource = 'manual' | 'graph'

export interface CalendarEvent {
  id: string
  title: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  source: EventSource
}

export interface DailyTask {
  id: string
  text: string
  done: boolean
}

export interface GoalStep {
  id: string
  text: string
  done: boolean
  scheduled: boolean
  x: number
  y: number
}

export interface Goal {
  id: string
  title: string
  x: number
  y: number
  steps: GoalStep[]
}

export type Theme = 'light' | 'dark'

export interface Settings {
  userName: string
  assistantName: string
  theme: Theme
  apiKey: string
}

export interface AppState {
  events: CalendarEvent[]
  dailyTasks: Record<string, DailyTask[]> // date -> tasks
  goals: Goal[]
  settings: Settings
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}
