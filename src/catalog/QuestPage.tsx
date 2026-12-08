import { ArrowDown, ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, MapPin, Ticket, UsersRound } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, api, messageOf } from '../api/client'
import { usePage, useRemote } from '../api/hooks'
import type { Booking, Quest, Session } from '../api/models'
import { useAuth } from '../auth/AuthProvider'
import { ErrorMessage, Notice } from '../ui/Feedback'
import { compactDay, localDay, localMidnight, localTime, money, players, plusDays } from '../ui/format'
import { catalogReferences } from './references'
import { reservationKey } from './reservationKey'

export function QuestPage() {
  const { id = '' } = useParams()
  const fetchQuest = useCallback((signal: AbortSignal) => api<Quest>('/quests/' + encodeURIComponent(id), { signal }), [id])
  const quest = useRemote(fetchQuest)
  const references = useRemote(catalogReferences)
  const place = references.data?.locations.find(item => item.id === quest.data?.locationId)
  const difficulty = references.data?.difficulties.find(item => item.id === quest.data?.difficultyId)
  return (
    <main className="container inner-page" id="main">
      <Link to="/#catalog" className="back-link"><ArrowLeft aria-hidden /> Каталог квестов</Link>
      {quest.loading && <Notice title="Загружаем квест" />}
      {quest.error && <Notice title="Квест недоступен" error
        action={<button type="button" className="button button-outline" onClick={quest.refresh}>Повторить</button>}>
        {quest.error}
      </Notice>}
      {quest.data && <>
        <title>{quest.data.title} · QuestBooking</title>
        <section className="quest-heading">
          <div>
            <h1>{quest.data.title}</h1>
            {quest.data.description && <p className="quest-story">{quest.data.description}</p>}
            {place && <div className="quest-address">
              <MapPin aria-hidden />
              <div>{place.city}, {place.address}{place.metro && <span className="muted"> · {place.metro}</span>}
                {place.mapUrl?.startsWith('https://') &&
                  <a className="text-link" href={place.mapUrl} target="_blank" rel="noreferrer">На карте</a>}
              </div>
            </div>}
          </div>
          <dl className="quest-spec">
            <div><dt><Clock3 aria-hidden /> Длительность</dt><dd>{quest.data.durationMinutes} мин</dd></div>
            <div><dt><UsersRound aria-hidden /> Команда</dt><dd>{players(quest.data.minPlayers, quest.data.maxPlayers)}</dd></div>
            {difficulty && <div><dt>Сложность</dt><dd>{difficulty.name}</dd></div>}
            {quest.data.minAge > 0 && <div><dt>Возраст</dt><dd>{quest.data.minAge}+</dd></div>}
            {quest.data.hasActors && <div><dt>Формат</dt><dd>С актёрами</dd></div>}
          </dl>
        </section>
        <Schedule key={quest.data.id} quest={quest.data} />
      </>}
    </main>
  )
}

function Schedule({ quest }: { quest: Quest }) {
  const [search, setSearch] = useSearchParams()
  const [today] = useState(localMidnight)
  const rawWeek = Number(search.get('week') ?? 0)
  const week = Number.isInteger(rawWeek) && rawWeek >= 0 && rawWeek <= 3 ? rawWeek : 0
  const selection = search.get('session')
  const from = plusDays(today, week * 7)
  const to = plusDays(from, 7)
  const sessions = usePage<Session>('/quests/' + quest.id + '/sessions', {
    from: from.toISOString(), to: to.toISOString(), limit: 56,
  })
  const selected = sessions.items.find(item => item.id === selection)
  const grouped = new Map<string, Session[]>()
  for (const session of sessions.items) {
    const date = localDay(session.startsAt)
    const rows = grouped.get(date)
    if (rows) rows.push(session)
    else grouped.set(date, [session])
  }

  function changeWeek(next: number) {
    setSearch(next ? { week: String(next) } : {}, { replace: true })
  }

  function select(id: string) {
    const next = new URLSearchParams(search)
    next.set('session', id)
    setSearch(next, { replace: true })
  }

  const [confirmed, setConfirmed] = useState<Booking>()

  return (
    <section className="schedule" aria-labelledby="schedule-title">
      <div className="section-heading">
        <h2 id="schedule-title">Выберите сеанс</h2>
        <span className="muted">Время вашего устройства</span>
      </div>
      <div className="schedule-grid">
        <div className="schedule-list">
          <div className="week-controls">
            <button className="icon-button" type="button" aria-label="Предыдущая неделя" disabled={week === 0}
              onClick={() => changeWeek(week - 1)}><ChevronLeft aria-hidden /></button>
            <strong><CalendarDays aria-hidden /> {compactDay(from)} — {compactDay(plusDays(to, -1))}</strong>
            <button className="icon-button" type="button" aria-label="Следующая неделя" disabled={week === 3}
              onClick={() => changeWeek(week + 1)}><ChevronRight aria-hidden /></button>
          </div>
          {sessions.loading && <Notice title="Загружаем расписание" />}
          {sessions.error && <Notice title="Расписание временно недоступно" error
            action={<button className="button button-outline" type="button" onClick={sessions.items.length ? sessions.loadMore : sessions.refresh}>Повторить</button>}>
            {sessions.error}
          </Notice>}
          {!sessions.loading && !sessions.error && !grouped.size &&
            <Notice title="Свободных сеансов на этой неделе нет" action={week < 3 ?
              <button className="button button-outline" onClick={() => changeWeek(week + 1)}>
                Следующая неделя <ArrowRight aria-hidden />
              </button> : undefined} />}
          {Array.from(grouped, ([date, rows]) => <div key={date} className="day-row">
            <h3>{date}</h3>
            <div className="slot-list">{rows.map(item =>
              <button key={item.id} type="button" className="slot" aria-pressed={selected?.id === item.id}
                onClick={() => { setConfirmed(undefined); select(item.id) }}>
                <strong>{localTime(item.startsAt)}</strong><span>{money(item.priceKopecks)}</span>
              </button>)}</div>
          </div>)}
          {sessions.hasMore && <div className="load-more">
            <button type="button" className="button button-outline" onClick={sessions.loadMore} disabled={sessions.more}>
              {sessions.more ? 'Загружаем…' : 'Ещё сеансы'} <ArrowDown aria-hidden />
            </button>
          </div>}
        </div>
        {confirmed ? <aside className="booking-ticket" aria-live="polite">
          <Ticket aria-hidden />
          <h3>{confirmed.status === 'confirmed' ? 'Бронь подтверждена' : 'Бронь найдена'}</h3>
          <p>Подробности доступны в ваших бронированиях</p>
          <Link className="button button-primary" to="/bookings">Мои бронирования <ArrowRight aria-hidden /></Link>
        </aside> : selected ? <BookTicket key={selected.id} session={selected} quest={quest} onBooked={booking => {
          setConfirmed(booking)
          sessions.refresh()
        }} onUnavailable={() => sessions.refresh()} /> : <aside className="booking-ticket">
          <Ticket aria-hidden />
          <h3>Ваш сеанс</h3>
          <p>Выберите время в расписании, чтобы увидеть стоимость и забронировать квест</p>
        </aside>}
      </div>
    </section>
  )
}

function BookTicket({ session, quest, onBooked, onUnavailable }: {
  session: Session; quest: Quest; onBooked: (booking: Booking) => void; onUnavailable: () => void
}) {
  const { user, token, checking } = useAuth()
  const [count, setCount] = useState(String(quest.minPlayers))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [unavailable, setUnavailable] = useState(false)

  async function book() {
    if (!user || !token || !Number.isInteger(Number(count))) return
    const key = reservationKey(user.id, session.id, Number(count))
    setBusy(true)
    setError(undefined)
    try {
      const result = await api<Booking>('/bookings', {
        method: 'POST', token, body: { id: key.id, sessionId: session.id, playerCount: Number(count) },
      })
      key.forget()
      onBooked(result)
    } catch (reason) {
      if (reason instanceof ApiError && reason.status < 500 && reason.status !== 401) key.forget()
      setError(messageOf(reason))
      setUnavailable(reason instanceof ApiError && ['session_already_booked', 'session_not_available'].includes(reason.code))
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="booking-ticket booking-ticket-selected">
      <Ticket aria-hidden />
      <h3>Ваш сеанс</h3>
      <p className="ticket-date">{localDay(session.startsAt)} · {localTime(session.startsAt)}</p>
      <form className="form-stack" onSubmit={event => { event.preventDefault(); void book() }}>
        <label>Игроков<input type="number" step={1} min={quest.minPlayers} max={quest.maxPlayers} required
          value={count} disabled={busy} onChange={event => setCount(event.target.value)} />
        </label>
        <div className="ticket-total"><span>За команду</span><strong>{money(session.priceKopecks)}</strong></div>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {unavailable ?
          <button type="button" className="button button-outline" onClick={onUnavailable}>Обновить расписание</button>
          : user?.role === 'admin' ? <p className="muted">Бронирование доступно с учётной записью клиента</p>
          : checking ? <p className="muted">Проверяем вход…</p>
          : !user ? <Link className="button button-primary"
            to="/login" state={{ returnTo: window.location.pathname + window.location.search }}>Войти и забронировать <ArrowRight aria-hidden /></Link>
          : <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Бронируем…' : 'Забронировать'} <ArrowRight aria-hidden />
          </button>}
      </form>
    </aside>
  )
}
