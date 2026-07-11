import type { AppState } from './types'

const KEY = 'jarvis-state-v1'

export const defaultState: AppState = {
  events: [],
  dailyTasks: {},
  goals: [],
  settings: {
    userName: '',
    assistantName: 'JARVIS',
    theme: 'light',
    apiKey: '',
  },
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(defaultState)
    const parsed = JSON.parse(raw) as Partial<AppState>
    return {
      ...structuredClone(defaultState),
      ...parsed,
      settings: { ...defaultState.settings, ...(parsed.settings ?? {}) },
    }
  } catch {
    return structuredClone(defaultState)
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function clearState(): void {
  localStorage.removeItem(KEY)
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}
