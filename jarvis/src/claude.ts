import { SYSTEM_PROMPT } from './systemPrompt'
import type { AppState, ChatMessage } from './types'

// Клиентский вызов Anthropic API. Ключ хранится локально (localStorage) —
// это подходит для личного использования, но не для публичного сайта.
const API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-5'

// --- Инструменты, которыми ассистент меняет данные приложения ---

export interface ToolActions {
  addEvent: (title: string, date: string, time: string) => string
  addTask: (text: string, date: string) => string
  listSchedule: () => string
  completeTask: (taskText: string, date: string) => string
}

const TOOLS = [
  {
    name: 'add_event',
    description:
      'Добавить событие в расписание пользователя. Используй, когда пользователь просит запланировать встречу, напоминание или событие с датой и временем.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Название события' },
        date: { type: 'string', description: 'Дата в формате YYYY-MM-DD' },
        time: { type: 'string', description: 'Время в формате HH:MM (24 часа)' },
      },
      required: ['title', 'date', 'time'],
    },
  },
  {
    name: 'add_task',
    description:
      'Добавить задачу в список дел на день. Используй, когда пользователь просит добавить дело или задачу без конкретного времени.',
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Текст задачи' },
        date: {
          type: 'string',
          description: 'Дата в формате YYYY-MM-DD. Если не указана — сегодня.',
        },
      },
      required: ['text', 'date'],
    },
  },
  {
    name: 'list_schedule',
    description:
      'Получить список всех предстоящих событий расписания. Используй, когда пользователь спрашивает о планах, встречах или расписании.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'complete_task',
    description:
      'Отметить задачу дня выполненной. Передай текст задачи (или его часть) и дату.',
    input_schema: {
      type: 'object',
      properties: {
        taskText: { type: 'string', description: 'Текст задачи или его часть' },
        date: { type: 'string', description: 'Дата задачи в формате YYYY-MM-DD' },
      },
      required: ['taskText', 'date'],
    },
  },
]

function runTool(name: string, input: Record<string, string>, actions: ToolActions): string {
  switch (name) {
    case 'add_event':
      return actions.addEvent(input.title, input.date, input.time)
    case 'add_task':
      return actions.addTask(input.text, input.date)
    case 'list_schedule':
      return actions.listSchedule()
    case 'complete_task':
      return actions.completeTask(input.taskText, input.date)
    default:
      return `Неизвестный инструмент: ${name}`
  }
}

// --- Контекст: текущие дата/время, ближайшие события, активные задачи ---

function buildContext(state: AppState): string {
  const now = new Date()
  const today = toISODate(now)
  const lines: string[] = []
  lines.push(`Сейчас: ${now.toLocaleString('ru-RU')} (сегодня ${today}).`)
  lines.push(`Имя пользователя: ${state.settings.userName || 'не указано'}.`)

  const upcoming = state.events
    .filter((e) => e.date > today || (e.date === today && e.time >= toHHMM(now)))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5)
  lines.push(
    upcoming.length
      ? 'Ближайшие события:\n' + upcoming.map((e) => `- ${e.date} ${e.time} — ${e.title}`).join('\n')
      : 'Ближайших событий нет.',
  )

  const tasks = state.dailyTasks[today] ?? []
  const open = tasks.filter((t) => !t.done)
  lines.push(
    tasks.length
      ? `Задачи на сегодня (${tasks.length - open.length}/${tasks.length} готово):\n` +
          tasks.map((t) => `- [${t.done ? 'x' : ' '}] ${t.text}`).join('\n')
      : 'Задач на сегодня нет.',
  )

  const activeGoals = state.goals.filter((g) => g.steps.some((s) => !s.done) || g.steps.length === 0)
  if (activeGoals.length) {
    lines.push(
      'Активные цели:\n' +
        activeGoals
          .map((g) => {
            const done = g.steps.filter((s) => s.done).length
            return `- ${g.title} (${done}/${g.steps.length} шагов)`
          })
          .join('\n'),
    )
  }
  return lines.join('\n\n')
}

export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function toHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// --- Цикл общения с tool use ---

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'thinking'; thinking: string; signature?: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, string> }

interface ApiMessage {
  role: 'user' | 'assistant'
  content: string | unknown[]
}

async function callApi(apiKey: string, messages: ApiMessage[], context: string) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // Требуется для вызова API напрямую из браузера (CORS)
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2048,
      system: [
        { type: 'text', text: SYSTEM_PROMPT },
        { type: 'text', text: `Текущий контекст приложения:\n\n${context}` },
      ],
      tools: TOOLS,
      messages,
    }),
  })
  if (!res.ok) {
    const body = await res.text()
    let msg = `Ошибка API (${res.status})`
    try {
      const parsed = JSON.parse(body)
      if (parsed?.error?.message) msg += `: ${parsed.error.message}`
    } catch {
      /* оставляем общий текст */
    }
    throw new Error(msg)
  }
  return (await res.json()) as { content: ContentBlock[]; stop_reason: string }
}

export async function sendToAssistant(
  apiKey: string,
  history: ChatMessage[],
  userText: string,
  state: AppState,
  actions: ToolActions,
): Promise<string> {
  if (!apiKey) {
    throw new Error('Добавьте ключ API в настройках (шестерёнка в шапке).')
  }
  const context = buildContext(state)
  const messages: ApiMessage[] = [
    ...history.map((m) => ({ role: m.role, content: m.text })),
    { role: 'user' as const, content: userText },
  ]

  // Цикл: пока модель просит инструменты — выполняем и возвращаем результаты
  for (let i = 0; i < 8; i++) {
    const response = await callApi(apiKey, messages, context)

    if (response.stop_reason !== 'tool_use') {
      return response.content
        .filter((b): b is Extract<ContentBlock, { type: 'text' }> => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
    }

    // Эхо полного содержимого ответа (включая thinking-блоки) обратно в историю
    messages.push({ role: 'assistant', content: response.content })

    const toolResults = response.content
      .filter((b): b is Extract<ContentBlock, { type: 'tool_use' }> => b.type === 'tool_use')
      .map((block) => ({
        type: 'tool_result',
        tool_use_id: block.id,
        content: runTool(block.name, block.input, actions),
      }))
    messages.push({ role: 'user', content: toolResults })
  }
  throw new Error('Ассистент не завершил задачу за разумное число шагов.')
}
