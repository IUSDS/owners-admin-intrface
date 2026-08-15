/**
 * Admin session store.
 *
 * Persists the bearer access token (plus the admin profile and expiry) so a
 * page refresh keeps the user signed in. This is the ONE place that reads or
 * writes the token — the API client pulls the token from here for every
 * request, and nothing else should touch localStorage for auth.
 */
import { config } from '../config/env.js'

const KEY = config.sessionStorageKey

// In-memory mirror so getToken() is cheap and works even if storage is blocked.
let cached = null

function read() {
  if (cached) return cached
  try {
    const raw = localStorage.getItem(KEY)
    cached = raw ? JSON.parse(raw) : null
  } catch {
    cached = null
  }
  return cached
}

/** Persist a full session: { access_token, expires_at, admin }. */
export function setSession(session) {
  cached = session ?? null
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage unavailable (private mode etc.) — in-memory mirror still works.
  }
}

/** Clear the session (logout). */
export function clearSession() {
  setSession(null)
}

export function getSession() {
  return read()
}

/** The raw bearer token, or null. Used by the API client. */
export function getToken() {
  return read()?.access_token ?? null
}

export function getAdmin() {
  return read()?.admin ?? null
}

/** True when a token exists and has not passed its `expires_at`. */
export function isSessionValid() {
  const s = read()
  if (!s?.access_token) return false
  if (!s.expires_at) return true
  return new Date(s.expires_at).getTime() > Date.now()
}
