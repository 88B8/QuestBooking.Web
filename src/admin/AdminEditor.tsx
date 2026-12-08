import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, api, messageOf, request } from '../api/client'
import { useRemote } from '../api/hooks'
import { ErrorMessage, Notice } from '../ui/Feedback'
import { localDate, localTime } from '../ui/format'
import { fieldsFor, payload, resources } from './resources'
import type { Entry, Field, References, Resource } from './resources'

export function AdminEditor({ resource, id, token, references, onCancel, onSaved }: {
  resource: Resource; id?: string; token?: string; references: References; onCancel: () => void; onSaved: () => void
}) {
  const path = '/admin/' + resource + (id ? '/' + id : '')
  const load = useCallback(async (signal: AbortSignal) =>
    id ? request<Entry>(path, { token, signal }) : { data: null, etag: null }, [id, path, token])
  const snapshot = useRemote(load)
  const [error, setError] = useState<string>()
  const [stale, setStale] = useState(false)
  const [saving, setSaving] = useState(false)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' })
    panel.current?.focus({ preventScroll: true })
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError(undefined)
    setStale(false)
    try {
      if (id && !snapshot.data?.etag) throw new Error('Сервер не передал версию записи')
      await api(path, { method: id ? 'PUT' : 'POST', token, etag: snapshot.data?.etag ?? undefined,
        body: payload(resource, form, Boolean(id)) })
      onSaved()
    } catch (reason) {
      setError(messageOf(reason))
      setStale(reason instanceof ApiError && reason.status === 412)
    } finally {
      setSaving(false)
    }
  }

  const entry = snapshot.data?.data ?? null
  return (
    <section ref={panel} tabIndex={-1} className="admin-editor" aria-labelledby="editor-heading">
      <div className="section-heading">
        <h3 id="editor-heading">{id ? resources[resource].edit : resources[resource].create}</h3>
        <button className="icon-button" aria-label="Закрыть форму" type="button" onClick={onCancel} disabled={saving}><X aria-hidden /></button>
      </div>
      {snapshot.loading ? <p className="muted" role="status">Загружаем запись…</p>
        : snapshot.error ? <Notice title="Не удалось открыть запись" error
            action={<button className="button button-outline" onClick={snapshot.refresh}>Повторить</button>}>{snapshot.error}</Notice>
        : <form onSubmit={save} className="editor-form">
          {entry && 'startsAt' in entry && <p className="muted field-wide">
            {references.quests.find(quest => quest.id === entry.questId)?.title ?? 'Сеанс'} · {localDate(entry.startsAt)}, {localTime(entry.startsAt)}
          </p>}
          {fieldsFor(resource, entry, references).map(field => <EditorField key={field.key} field={field} />)}
          {error && <div className="field-wide"><ErrorMessage>{error}</ErrorMessage></div>}
          <div className="button-row field-wide">
            {stale ? <button className="button button-primary" type="button" onClick={() => {
              setError(undefined); setStale(false); snapshot.refresh()
            }}>Загрузить с сервера</button>
              : <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить'}</button>}
            <button className="button button-outline" type="button" disabled={saving} onClick={onCancel}>Отмена</button>
          </div>
        </form>}
    </section>
  )
}

function EditorField({ field }: { field: Field }) {
  if (field.type === 'check') return <label className="checkbox"><input type="checkbox" name={field.key}
    defaultChecked={Boolean(field.value)} /> {field.label}</label>
  if (field.type === 'choices') return <fieldset className="field-wide choices">
    <legend>{field.label}</legend>
    {field.options?.length ? field.options.map(option => <label className="checkbox" key={option.id}>
      <input type="checkbox" name={field.key} value={option.id}
        defaultChecked={Array.isArray(field.value) && field.value.includes(option.id)} /> {option.label}
    </label>) : <span className="muted">Жанров пока нет</span>}
  </fieldset>

  const value = typeof field.value === 'number' || typeof field.value === 'string' ? field.value : ''
  return <label className={field.type === 'textarea' ? 'field-wide' : undefined}>{field.label}
    {field.type === 'textarea' ? <textarea name={field.key} defaultValue={value} maxLength={field.max} rows={4} />
      : field.type === 'select' ? <select name={field.key} defaultValue={value} required={field.required}>
        <option value="">Выберите</option>
        {field.options?.map(option => <option value={option.id} key={option.id}>{option.label}</option>)}
      </select>
      : <input name={field.key} type={field.type ?? 'text'} defaultValue={value}
        required={field.required} maxLength={field.max} min={field.min}
        max={field.type === 'number' ? 2147483647 : undefined} />}
  </label>
}
