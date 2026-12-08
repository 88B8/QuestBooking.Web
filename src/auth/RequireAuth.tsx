import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Notice } from '../ui/Feedback'
import { useAuth } from './AuthProvider'

export function RequireAuth({ role }: { role: 'admin' | 'client' }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.checking) return <main className="container inner-page" id="main"><Notice title="Проверяем вход" /></main>
  if (!auth.user) return <Navigate to="/login" state={{ returnTo: location.pathname + location.search }} replace />
  if (auth.user.role !== role) {
    const target = auth.user.role === 'admin' ? '/admin/bookings' : '/'
    return (
      <main className="container inner-page" id="main">
        <Notice title="Раздел недоступен для этой учётной записи"
          action={<Link className="button button-outline" to={target}>
            {auth.user.role === 'admin' ? 'К управлению бронями' : 'В каталог'}
          </Link>} />
      </main>
    )
  }
  return <Outlet />
}
