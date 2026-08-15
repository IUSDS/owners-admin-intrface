/**
 * Auth state for the whole app.
 *
 * Holds the current admin + auth status, exposes login/logout, and rehydrates
 * from the persisted session on load. Route guards and the top bar read from
 * here via the useAuth() hook.
 */
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import * as authApi from '../api/auth.js'
import { getSession, isSessionValid } from '../lib/session.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => getSession()?.admin ?? null)
  const [status, setStatus] = useState('loading') // 'loading' | 'authed' | 'anon'

  // On mount: if a valid token is stored, confirm it against the backend.
  useEffect(() => {
    let active = true
    async function bootstrap() {
      if (!isSessionValid()) {
        if (active) setStatus('anon')
        return
      }
      try {
        await authApi.getCurrentAdmin()
        if (active) setStatus('authed')
      } catch {
        // Token rejected/expired — client already cleared the session.
        if (active) {
          setAdmin(null)
          setStatus('anon')
        }
      }
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const session = await authApi.login(credentials)
    setAdmin(session.admin)
    setStatus('authed')
    return session
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setAdmin(null)
    setStatus('anon')
  }, [])

  const value = {
    admin,
    status,
    isAuthenticated: status === 'authed',
    isLoading: status === 'loading',
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
