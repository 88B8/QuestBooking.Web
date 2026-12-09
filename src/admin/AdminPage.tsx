import { ArrowRight, CalendarDays, DoorOpen, Gauge, LayoutList, MapPin, Tag, Ticket } from 'lucide-react'
import { Link, Navigate, NavLink, useParams } from 'react-router-dom'
import { BookingsPage } from '../bookings/BookingsPage'
import { AdminCatalog } from './AdminCatalog'
import { isResource, resources } from './resources'

const navigation = [
  { path: 'quests', title: resources.quests.label, Icon: DoorOpen },
  { path: 'sessions', title: resources.sessions.label, Icon: CalendarDays },
  { path: 'bookings', title: 'Брони', Icon: Ticket },
  { path: 'locations', title: resources.locations.label, Icon: MapPin },
  { path: 'difficulties', title: resources.difficulties.label, Icon: Gauge },
  { path: 'genres', title: resources.genres.label, Icon: Tag },
]

export function AdminPage() {
  const { resource } = useParams()
  if (resource !== undefined && resource !== 'bookings' && !isResource(resource)) return <Navigate to="/admin" replace />
  return (
    <main className="container inner-page" id="main">
      <title>Панель управления · QuestBooking</title>
      <h1 className="admin-title">Панель управления</h1>
      <div className="admin-layout">
        <nav className="admin-nav" aria-label="Разделы управления">
          <NavLink to="/admin" end><LayoutList aria-hidden /> Обзор</NavLink>
          {navigation.map(({ path, title, Icon }) =>
            <NavLink key={path} to={'/admin/' + path} end><Icon aria-hidden /> {title}</NavLink>)}
        </nav>
        {resource === undefined ? <AdminOverview /> : resource === 'bookings'
          ? <BookingsPage admin />
          : <AdminCatalog resource={resource} key={resource} />}
      </div>
    </main>
  )
}

function AdminOverview() {
  return (
    <div className="admin-overview">
      <section aria-labelledby="admin-operations">
        <h2 id="admin-operations">Квесты и брони</h2>
        <ul className="admin-sections">
          <li>
            <div><h3><Link to="/admin/quests">Квесты</Link></h3><p>Описание, размер команды и публикация в каталоге</p></div>
            <Link className="button button-outline" to="/admin/quests?new=1">Добавить квест</Link>
          </li>
          <li>
            <div><h3><Link to="/admin/sessions">Сеансы</Link></h3><p>Время, цена за команду и доступность для брони</p></div>
            <Link className="button button-outline" to="/admin/sessions?new=1">Добавить сеанс</Link>
          </li>
          <li>
            <div><h3><Link to="/admin/bookings">Брони</Link></h3><p>Статусы, отмена и завершение</p></div>
            <Link className="text-link" to="/admin/bookings">Открыть брони <ArrowRight aria-hidden /></Link>
          </li>
        </ul>
      </section>
      <section aria-labelledby="admin-references">
        <h2 id="admin-references">Справочники</h2>
        <div className="button-row">
          <Link className="button button-outline" to="/admin/locations">Локации</Link>
          <Link className="button button-outline" to="/admin/difficulties">Сложности</Link>
          <Link className="button button-outline" to="/admin/genres">Жанры</Link>
        </div>
      </section>
    </div>
  )
}
