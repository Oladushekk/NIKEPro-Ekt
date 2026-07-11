import { useEffect, useState } from 'react'
import type { Theme } from '../types'

interface Props {
  assistantName: string
  theme: Theme
  onToggleTheme: () => void
  onOpenSettings: () => void
}

export default function Header({ assistantName, theme, onToggleTheme, onOpenSettings }: Props) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const date = now.toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  })
  const time = now.toLocaleTimeString('ru-RU')

  return (
    <header className="header">
      <div className="brand">{assistantName}</div>
      <div className="right">
        <div className="clock" aria-live="off">
          <div className="time">{time}</div>
          <div>{date}</div>
        </div>
        <button
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          aria-label="Переключить тему"
        >
          {theme === 'light' ? '☾' : '☀'}
        </button>
        <button
          className="icon-btn"
          onClick={onOpenSettings}
          title="Настройки"
          aria-label="Настройки"
        >
          ⚙
        </button>
      </div>
    </header>
  )
}
