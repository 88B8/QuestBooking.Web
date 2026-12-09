import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, KeyRound } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, messageOf } from '../api/client'
import type { User } from '../api/models'
import { ErrorMessage, Notice } from '../ui/Feedback'
import { useAuth } from './AuthProvider'

export function AuthPage({ register = false }: { register?: boolean }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requested = (location.state as { returnTo?: string } | null)?.returnTo
  const destination = requested?.startsWith('/') && !requested.startsWith('//') ? requested : null
  const adminEntry = !register && /^\/admin(?:[/?]|$)/.test(destination ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  if (auth.checking) return <div className="container inner-page"><Notice title="Проверяем вход" /></div>
  if (auth.user) return <Navigate to={afterSignIn(auth.user, destination)} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const login = String(form.get('login')).trim()
    const password = String(form.get('password'))
    setBusy(true)
    setError(undefined)
    try {
      if (register) {
        const email = String(form.get('email') ?? '').trim()
        const phone = String(form.get('phone') ?? '').trim()
        await api('/auth/register', {
          method: 'POST',
          body: { login, password, fullName: String(form.get('fullName')).trim(), email: email || null, phone: phone || null },
        })
        navigate('/login', { replace: true, state: { returnTo: destination, login, registered: true } })
      } else {
        const user = await auth.signIn(login, password)
        navigate(afterSignIn(user, destination), { replace: true })
      }
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setBusy(false)
    }
  }

  const state = location.state as { login?: string; registered?: boolean } | null
  return (
    <main className="container auth-area" id="main">
      <title>{register ? 'Регистрация · QuestBooking' : 'Вход · QuestBooking'}</title>
      <section className="auth-card" aria-labelledby="auth-title">
        <KeyRound aria-hidden />
        <h1 id="auth-title">{register ? 'Регистрация' : adminEntry ? 'Вход для администратора' : 'Вход в QuestBooking'}</h1>
        {state?.registered ? <p className="success-text" role="status">Учётная запись создана. Войдите, чтобы продолжить</p> :
          <p>{register ? 'Создайте учётную запись для бронирования сеансов'
            : adminEntry ? 'Войдите с учётной записью администратора'
            : 'Войдите, чтобы забронировать сеанс и посмотреть свои брони'}</p>}
        <form className="form-stack" onSubmit={submit}>
          {register && <label>Имя и фамилия<input name="fullName" autoComplete="name" required maxLength={200} /></label>}
          <label>Логин<input name="login" autoComplete="username" required maxLength={64}
            defaultValue={state?.login} placeholder={register ? 'Латинские буквы и цифры' : undefined} /></label>
          {register && <div className="field-pair">
            <label>Почта <span>необязательно</span><input name="email" type="email" autoComplete="email" maxLength={254} /></label>
            <label>Телефон <span>необязательно</span><input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          </div>}
          <label>Пароль<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
            required minLength={register ? 12 : 1} maxLength={128}
            placeholder={register ? 'От 12 символов' : undefined} /></label>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Выполняем…' : register ? 'Создать учётную запись' : 'Войти'} <ArrowRight aria-hidden />
          </button>
        </form>
        {!adminEntry && <p className="auth-switch">
          {register ? 'Уже есть учётная запись? ' : 'Впервые здесь? '}
          <Link to={register ? '/login' : '/register'} state={{ returnTo: destination }}>
            {register ? 'Войти' : 'Зарегистрироваться'}
          </Link>
        </p>}
      </section>
    </main>
  )
}

function afterSignIn(user: User, destination: string | null) {
  const path = destination?.split('?')[0]
  if (user.role === 'admin' && path === '/bookings') return '/admin/bookings'
  if (destination) return destination
  return user.role === 'admin' ? '/admin' : '/'
}
