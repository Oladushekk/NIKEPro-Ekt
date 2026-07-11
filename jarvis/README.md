# JARVIS — персональный ассистент-планировщик

Минималистичное веб-приложение: задачи на день, расписание, планы-графы и чат с Claude.

## Запуск

```bash
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно http://localhost:5173).

Продакшен-сборка: `npm run build` → статические файлы в `dist/`.

## Настройка ассистента

1. Нажмите шестерёнку в шапке.
2. Введите ключ Anthropic API (создаётся на https://platform.claude.com).
3. Откройте чат кнопкой в правом нижнем углу или по **Ctrl+J** (Cmd+J на Mac).

Ключ хранится только в localStorage вашего браузера и уходит напрямую в
`api.anthropic.com` (модель `claude-sonnet-5`). Это нормально для личного
использования, но не публикуйте такую сборку с ключом в интернете.

Ассистент умеет реально менять данные через tool use: `add_event`, `add_task`,
`list_schedule`, `complete_task` — попросите «добавь встречу завтра в 15:00».

## Вкладки

- **Обзор** — приветствие, кольцо прогресса за сегодня, ближайшие события, счётчики целей.
- **Сегодня** — задачи дня со шкалой выполнения; дни листаются стрелками ‹ ›.
- **Расписание** — события с датой и временем, сгруппированы по датам.
- **Планы** — холст с целями и шагами: перетаскивание (мышь и тач), чекбоксы,
  кнопка «в расписание» создаёт событие и помечает шаг.

Все данные живут в одном ключе localStorage (`jarvis-state-v1`) — см. `src/storage.ts`.

## Как обернуть в десктоп (по желанию)

### Tauri (рекомендую — лёгкий бинарник)

```bash
npm install -D @tauri-apps/cli
npx tauri init   # frontend dist: ../dist, dev command: npm run dev, dev url: http://localhost:5173
npx tauri dev    # разработка
npx tauri build  # установщик
```

Понадобится Rust (https://rustup.rs).

### Electron (проще, но тяжелее)

```bash
npm install -D electron
```

Создайте `electron/main.js`, который открывает `BrowserWindow` с `dist/index.html`,
и добавьте скрипт `"desktop": "electron electron/main.js"`. Для установщиков —
`electron-builder`.

## Структура

```
src/
  App.tsx            — состояние приложения, вкладки, горячая клавиша
  claude.ts          — вызовы Anthropic API + цикл tool use
  systemPrompt.ts    — характер JARVIS
  storage.ts         — localStorage (один JSON-ключ)
  types.ts           — модель данных
  components/        — Header, Overview, Today, Schedule, Planner, Assistant, SettingsModal
```
