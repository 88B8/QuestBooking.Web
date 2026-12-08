import { ArrowDown, ArrowRight, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, messageOf } from '../api/client'
import { usePage } from '../api/hooks'
import { bookingStatuses } from '../api/models'
import type { Booking, BookingStatus } from '../api/models'
import { useAuth } from '../auth/AuthProvider'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ErrorMessage, Notice } from '../ui/Feedback'
import { localDate, localTime, money } from '../ui/format'

export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  return <span className={'booking-status state-' + status}>{bookingStatuses[status]}</span>
}

export function BookingsPage({ admin = false }: { admin?: boolean }) {
  const { token } = useAuth()
  const base = admin ? '/admin/bookings' : '/bookings'
  const [status, setStatus] = useState('')
  const [sessionId, setSessionId] = useState('')
  const bookings = usePage<Booking>(base, { limit: 20, status, sessionId }, token)
  const [change, setChange] = useState<{ booking: Booking; action: 'cancel' | 'complete' }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [feedback, setFeedback] = useState<string>()

  async function submit() {
    if (!change) return
    setBusy(true)
    setError(undefined)
    setFeedback(undefined)
    try {
      await api<Booking>(base + '/' + change.booking.id + '/' + change.action, { method: 'POST', token })
      setFeedback(change.action === 'cancel' ? 'Бронь отменена' : 'Бронь завершена')
      bookings.refresh()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
      setChange(undefined)
    }
  }

  return (
    <section className="bookings-area" aria-labelledby="bookings-title">
      <title>{admin ? 'Управление бронями · QuestBooking' : 'Мои бронирования · QuestBooking'}</title>
      <div className="section-heading">
        {admin ? <h2 id="bookings-title">Брони</h2> : <h1 id="bookings-title">Мои бронирования</h1>}
        {!admin && <Link to="/#catalog" className="text-link">В каталог <ArrowRight aria-hidden /></Link>}
      </div>
      {admin && <form className="admin-booking-filters" onSubmit={event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        setStatus(String(form.get('status') ?? ''))
        setSessionId(String(form.get('sessionId') ?? '').trim())
        setError(undefined)
      }}>
        <label>Статус <select name="status"><option value="">Все статусы</option>
          {Object.entries(bookingStatuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select></label>
        <label>ID сеанса<input name="sessionId" placeholder="UUID" /></label>
        <button className="button button-outline" type="submit">Применить</button>
      </form>}
      {feedback && <p className="success-text" role="status">{feedback}</p>}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {bookings.loading ? <Notice title="Загружаем бронирования" /> : <>
        {bookings.error && <Notice title="Не удалось загрузить брони" error
          action={<button className="button button-outline" onClick={bookings.items.length ? bookings.loadMore : bookings.refresh}>Повторить</button>}>
          {bookings.error}
        </Notice>}
        {!bookings.error && bookings.items.length === 0 && <Notice
          title={admin ? 'Брони не найдены' : 'У вас пока нет бронирований'}
          action={!admin ? <Link to="/#catalog" className="button button-primary">Выбрать квест <ArrowRight aria-hidden /></Link> : undefined}>
          {!admin && 'Выберите квест и время сеанса в каталоге'}
        </Notice>}
        <div className="booking-history">
          {bookings.items.map(booking => {
            const canCancel = booking.status === 'confirmed' || booking.status === 'pending'
            return (
              <article className="history-ticket" key={booking.id} aria-label={'Бронь ' + booking.id}>
                <div className="history-main">
                  <div className="history-heading"><Ticket aria-hidden /><BookingStatusLabel status={booking.status} /></div>
                  <h3>Бронь № {booking.id.slice(0, 8).toUpperCase()}</h3>
                  <dl>
                    <div><dt>Создана</dt><dd>{localDate(booking.createdAt)}, {localTime(booking.createdAt)}</dd></div>
                    <div><dt>Игроков</dt><dd>{booking.playerCount}</dd></div>
                    {booking.completedAt && <div><dt>Завершена</dt><dd>{localDate(booking.completedAt)}, {localTime(booking.completedAt)}</dd></div>}
                    {admin && <>
                      <div><dt>Сеанс</dt><dd className="id-value">{booking.sessionId}</dd></div>
                      <div><dt>Клиент</dt><dd className="id-value">{booking.userId}</dd></div>
                    </>}
                  </dl>
                </div>
                <div className="history-tail">
                  <strong>{money(booking.totalPrice)}</strong>
                  {canCancel && <button className="text-button" type="button" onClick={() => setChange({ booking, action: 'cancel' })}>Отменить бронь</button>}
                  {admin && booking.status === 'confirmed' && <button className="button button-outline button-small" type="button"
                    onClick={() => setChange({ booking, action: 'complete' })}>Завершить</button>}
                </div>
              </article>
            )
          })}
        </div>
        {bookings.hasMore && <div className="load-more"><button className="button button-outline" onClick={bookings.loadMore} disabled={bookings.more}>
          {bookings.more ? 'Загружаем…' : 'Ещё брони'} <ArrowDown aria-hidden />
        </button></div>}
      </>}
      {change && <ConfirmDialog
        title={change.action === 'cancel' ? 'Отменить бронь?' : 'Завершить бронь?'}
        description={change.action === 'cancel' ? 'Сеанс освободится для других игроков, если он ещё доступен' : 'Подтвердите, что квест состоялся'}
        confirm={change.action === 'cancel' ? 'Отменить бронь' : 'Завершить бронь'}
        busy={busy} onClose={() => setChange(undefined)} onConfirm={submit} />}
    </section>
  )
}
