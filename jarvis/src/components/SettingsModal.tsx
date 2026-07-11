import { useState } from 'react'
import type { Settings } from '../types'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClearAll: () => void
  onClose: () => void
}

export default function SettingsModal({ settings, onSave, onClearAll, onClose }: Props) {
  const [draft, setDraft] = useState(settings)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Настройки">
        <h3>Настройки</h3>

        <div className="field">
          <label htmlFor="s-user">Ваше имя</label>
          <input
            id="s-user"
            value={draft.userName}
            onChange={(e) => setDraft({ ...draft, userName: e.target.value })}
            placeholder="Как к вам обращаться"
          />
        </div>

        <div className="field">
          <label htmlFor="s-assistant">Имя ассистента</label>
          <input
            id="s-assistant"
            value={draft.assistantName}
            onChange={(e) => setDraft({ ...draft, assistantName: e.target.value || 'JARVIS' })}
          />
        </div>

        <div className="field">
          <label htmlFor="s-key">Ключ Anthropic API</label>
          <input
            id="s-key"
            type="password"
            value={draft.apiKey}
            onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
            placeholder="sk-ant-…"
            autoComplete="off"
          />
          <div className="note">
            Ключ хранится только в этом браузере (localStorage) и отправляется напрямую в
            Anthropic. Это годится для личного использования, но не публикуйте такую сборку в
            интернете с вашим ключом.
          </div>
        </div>

        <div className="field">
          <label htmlFor="s-theme">Тема</label>
          <select
            id="s-theme"
            value={draft.theme}
            onChange={(e) => setDraft({ ...draft, theme: e.target.value as Settings['theme'] })}
          >
            <option value="light">Светлая</option>
            <option value="dark">Тёмная</option>
          </select>
        </div>

        <div className="modal-actions">
          <button
            className="danger-btn"
            onClick={() => {
              if (window.confirm('Удалить все данные приложения? Это действие необратимо.')) {
                onClearAll()
              }
            }}
          >
            Очистить все данные
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn ghost" onClick={onClose}>
              Отмена
            </button>
            <button
              className="btn"
              onClick={() => {
                onSave(draft)
                onClose()
              }}
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
