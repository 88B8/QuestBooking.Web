import { useEffect, useState } from 'react'
import { ArrowUpRight, DoorOpen, Menu, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'

export function Shell() {
  const { user, checking, signOut } = useAuth()
  const location = useLocation()
  const [expandedAt, setExpandedAt] = useState<string>()
  const open = expandedAt === location.key

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0)
    else document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [location.pathname, location.hash])

  return (
    <>
      <a className="skip" href="#main">К содержанию</a>
      <header className="site-header">
        <div className="container header-row">
          <Link to="/" className="brand" aria-label="QuestBooking, главная">
            <span className="brand-mark"><DoorOpen aria-hidden /></span>
            QuestBooking
          </Link>
          <button className="icon-button mobile-menu" type="button" aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={open} aria-controls="main-nav" onClick={() => setExpandedAt(open ? undefined : location.key)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
          <div className={'header-menu' + (open ? ' open' : '')} id="main-nav">
            <nav aria-label="Основная навигация">
              <NavLink to="/" end>Каталог</NavLink>
              <NavLink to="/bookings">Мои бронирования</NavLink>
              {user?.role === 'admin' && <NavLink to="/admin">Админ-панель</NavLink>}
            </nav>
            <div className="header-account">
              {checking ? <span className="muted">Проверяем вход…</span> : user ? <>
                <span className="account-name" title={user.fullName}>{user.fullName}</span>
                <button className="button button-outline button-small" type="button" onClick={signOut}>Выйти</button>
              </> : <NavLink to="/login" className="button button-outline button-small">Войти <ArrowUpRight aria-hidden /></NavLink>}
            </div>
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="site-footer">
        <div className="container footer-row">
          <Link to="/" className="brand footer-brand"><DoorOpen aria-hidden /> QuestBooking</Link>
          <nav aria-label="Навигация в подвале">
            <Link to="/">Каталог</Link><Link to="/bookings">Мои бронирования</Link>
            {!checking && !user && <Link to="/admin">Вход для администратора</Link>}
          </nav>
        </div>
      </footer>
    </>
  )
}
