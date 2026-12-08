import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError, api } from '../api/client'
import type { AccessToken, User } from '../api/models'

type Credential = { token: string; expiresAt: number }
type Auth = {
  user: User | null
  token?: string
  checking: boolean
  signIn: (login: string, password: string) => Promise<User>
  signOut: () => void
}

const key = 'questbooking:session'
const AuthContext = createContext<Auth | null>(null)

function readCredential(): Credential | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Credential | null
    if (typeof value?.token === 'string' && value.expiresAt > Date.now()) return value
    sessionStorage.removeItem(key)
  } catch {
    // The session is still usable in memory when browser storage is disabled.
  }
  return null
}

function storeCredential(value: Credential | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value))
    else sessionStorage.removeItem(key)
  } catch {
    // Browser storage is optional.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [credential, setCredential] = useState(readCredential)
  const [profile, setProfile] = useState<{ token: string; user: User } | null>(null)
  const [unavailable, setUnavailable] = useState<string>()
  const signOut = useCallback(() => {
    storeCredential(null)
    setCredential(null)
    setProfile(null)
    setUnavailable(undefined)
  }, [])

  useEffect(() => {
    if (!credential) return
    const handleExpired = (event: Event) => {
      if ((event as CustomEvent<string>).detail === credential.token) signOut()
    }
    const timer = window.setTimeout(signOut, Math.max(0, credential.expiresAt - Date.now()))
    window.addEventListener('questbooking:session-expired', handleExpired)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('questbooking:session-expired', handleExpired)
    }
  }, [credential, signOut])

  useEffect(() => {
    if (!credential || profile?.token === credential.token) return
    const controller = new AbortController()
    void api<User>('/users/me', { token: credential.token, signal: controller.signal }).then(user => {
      if (!controller.signal.aborted) setProfile({ token: credential.token, user })
    }, error => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) signOut()
      else setUnavailable(credential.token)
    })
    return () => controller.abort()
  }, [credential, profile, signOut])

  async function signIn(login: string, password: string) {
    const access = await api<AccessToken>('/auth/login', { method: 'POST', body: { login, password } })
    const user = await api<User>('/users/me', { token: access.accessToken })
    const next = { token: access.accessToken, expiresAt: Date.now() + access.expiresIn * 1000 }
    setUnavailable(undefined)
    setProfile({ token: next.token, user })
    setCredential(next)
    storeCredential(next)
    return user
  }

  const user = profile?.token === credential?.token ? profile?.user ?? null : null
  return (
    <AuthContext.Provider value={{
      user, token: user ? credential?.token : undefined,
      checking: Boolean(credential && !user && unavailable !== credential.token), signIn, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider is required')
  return auth
}
