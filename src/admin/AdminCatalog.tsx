import { ArrowDown, Pencil, Plus, Archive } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, listAll, messageOf, request } from '../api/client'
import { usePage, useRemote } from '../api/hooks'
import type { Location, Named, Quest } from '../api/models'
import { useAuth } from '../auth/AuthProvider'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ErrorMessage, Notice } from '../ui/Feedback'
import { localDate, localTime, money } from '../ui/format'
import { AdminEditor } from './AdminEditor'
import { resources } from './resources'
import type { Entry, References, Resource } from './resources'

export function AdminCatalog({ resource }: { resource: Resource }) {
  const { token } = useAuth()
  const path = '/admin/' + resource
  const listing = usePage<Entry>(path, { limit: 20 }, token)
  const [search, setSearch] = useSearchParams()
  const [editingId, setEditingId] = useState<string>()
  const creating = search.get('new') === '1'
  const [target, setTarget] = useState<{ id: string; label: string; etag: string }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [feedback, setFeedback] = useState<string>()

  const loadReferences = useCallback(async (signal: AbortSignal): Promise<References> => {
    const options = { token, signal }
    const [locations, difficulties, genres, quests] = await Promise.all([
      resource === 'quests' ? listAll<Location>('/admin/locations', options) : Promise.resolve([]),
      resource === 'quests' ? listAll<Named>('/admin/difficulties', options) : Promise.resolve([]),
      resource === 'quests' ? listAll<Named>('/admin/genres', options) : Promise.resolve([]),
      resource === 'sessions' ? listAll<Quest>('/admin/quests', options) : Promise.resolve([]),
    ])
    return { locations, difficulties, genres, quests }
  }, [resource, token])
  const references = useRemote(loadReferences)

  function closeEditor() {
    setEditingId(undefined)
    if (creating) {
      const next = new URLSearchParams(search)
      next.delete('new')
      setSearch(next, { replace: true })
    }
  }

  function saved() {
    setFeedback(editingId ? 'Изменения сохранены' : 'Запись добавлена')
    closeEditor()
    listing.refresh()
  }

  async function prepareArchive(row: Entry) {
    setError(undefined)
    setFeedback(undefined)
    setBusy(true)
    try {
      const current = await request<Entry>(path + '/' + row.id, { token })
      if (!current.etag) throw new Error('Сервер не передал версию записи')
      setTarget({ id: current.data.id, label: titleOf(current.data, references.data), etag: current.etag })
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  async function archive() {
    if (!target) return
    setBusy(true)
    setError(undefined)
    try {
      await api(path + '/' + target.id, { method: 'DELETE', token, etag: target.etag })
      if (editingId === target.id) closeEditor()
      setFeedback('Запись отправлена в архив')
      listing.refresh()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
      setTarget(undefined)
    }
  }

  return (
    <section className="admin-content" aria-labelledby="admin-resource">
      <div className="section-heading">
        <h2 id="admin-resource">{resources[resource].label}</h2>
        <button className="button button-primary" type="button" onClick={() => {
          setEditingId(undefined)
          setSearch({ new: '1' }, { replace: true })
          setFeedback(undefined)
        }}>
          <Plus aria-hidden /> {resources[resource].create}
        </button>
      </div>
      {feedback && <p className="success-text" role="status">{feedback}</p>}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {(creating || editingId) && (references.data ? <AdminEditor
        key={editingId ?? 'new'}
        resource={resource} id={editingId} token={token} references={references.data}
        onCancel={closeEditor} onSaved={saved} />
        : <Notice title={references.error ? 'Не удалось загрузить данные для формы' : 'Загружаем данные для формы'} error={Boolean(references.error)}
            action={references.error ? <button className="button button-outline" onClick={references.refresh}>Повторить</button> : undefined}>
            {references.error}
          </Notice>)}
      {listing.loading ? <Notice title="Загружаем записи" /> : <>
        {listing.error && <Notice title="Не удалось загрузить записи" error
          action={<button className="button button-outline" onClick={listing.items.length ? listing.loadMore : listing.refresh}>Повторить</button>}>
          {listing.error}
        </Notice>}
        {!listing.error && !listing.items.length && <Notice title="Записей пока нет" />}
        {listing.items.length > 0 && <div className="admin-table-wrap">
          <table>
            <thead><tr><th scope="col">{resource === 'sessions' ? 'Квест и время' : 'Название'}</th>
              <th scope="col">{resource === 'sessions' ? 'Цена и доступность' : 'Сведения'}</th>
              <th scope="col">Действия</th></tr></thead>
            <tbody>{listing.items.map(row => {
              const title = titleOf(row, references.data)
              return <tr key={row.id} className={editingId === row.id ? 'row-selected' : undefined}>
                <th scope="row">{title}{'startsAt' in row && <small>{localDate(row.startsAt)}, {localTime(row.startsAt)}</small>}</th>
                <td>{describe(row)}</td>
                <td><div className="table-actions">
                  <button className="icon-button" type="button" aria-label={'Редактировать: ' + title}
                    onClick={() => { closeEditor(); setEditingId(row.id); setFeedback(undefined) }}><Pencil aria-hidden /></button>
                  <button className="icon-button" type="button" aria-label={'Архивировать: ' + title} disabled={busy}
                    onClick={() => { void prepareArchive(row) }}><Archive aria-hidden /></button>
                </div></td>
              </tr>
            })}</tbody>
          </table>
        </div>}
        {listing.hasMore && <div className="load-more"><button className="button button-outline" disabled={listing.more} onClick={listing.loadMore}>
          {listing.more ? 'Загружаем…' : 'Ещё записи'} <ArrowDown aria-hidden />
        </button></div>}
      </>}
      {target && <ConfirmDialog title="Архивировать запись?" description={'Запись «' + target.label + '» исчезнет из активных списков'}
        confirm="Архивировать" busy={busy} onClose={() => setTarget(undefined)} onConfirm={archive} />}
    </section>
  )
}

function titleOf(row: Entry, references?: References) {
  if ('title' in row) return row.title
  if ('name' in row) return row.name
  return references?.quests.find(quest => quest.id === row.questId)?.title ?? 'Сеанс ' + row.id.slice(0, 8)
}

function describe(row: Entry) {
  if ('title' in row) return row.isActive ? 'В каталоге' : 'Скрыт'
  if ('startsAt' in row) return money(row.priceKopecks) + (row.isOpen ? ' · Открыт' : ' · Закрыт')
  if ('city' in row) return row.city + ', ' + row.address
  return '—'
}
