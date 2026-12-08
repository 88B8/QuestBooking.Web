import { CalendarDays, DoorOpen, Gauge, MapPin, Tag, Ticket } from 'lucide-react'
import { Navigate, NavLink, useParams } from 'react-router-dom'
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
  const { resource = 'quests' } = useParams()
  if (resource !== 'bookings' && !isResource(resource)) return <Navigate to="/admin/quests" replace />
  return (
    <main className="container inner-page" id="main">
      <title>Управление · QuestBooking</title>
      <h1 className="admin-title">Управление</h1>
      <div className="admin-layout">
        <nav className="admin-nav" aria-label="Разделы управления">
          {navigation.map(({ path, title, Icon }) =>
            <NavLink key={path} to={'/admin/' + path} end><Icon aria-hidden /> {title}</NavLink>)}
        </nav>
        {resource === 'bookings' ? <BookingsPage admin /> : <AdminCatalog resource={resource} key={resource} />}
      </div>
    </main>
  )
}
