/**
 * Auth service — wraps the /admin/auth endpoints.
 * Reference: OwnersApp.doc/Admin Flag Workflow.md
 */
import { api } from './client.js'
import { endpoints } from './endpoints.js'
import { setSession, clearSession } from '../lib/session.js'

/**
 * Log in with admin credentials (form-urlencoded, per backend contract).
 * Persists the returned session and returns { admin, access_token, expires_at }.
 */
export async function login({ username, password }) {
  const res = await api.post(endpoints.auth.login, {
    form: { username, password },
    auth: false,
  })

  const session = res?.data
  if (!session?.access_token) {
    throw new Error('Login succeeded but no access token was returned.')
  }
  setSession(session)
  return session
}

/** Fetch the currently authenticated admin (validates the stored token). */
export async function getCurrentAdmin() {
  return api.get(endpoints.auth.currentAdmin)
}

/** Log out on the backend, then clear the local session regardless of result. */
export async function logout() {
  try {
    await api.post(endpoints.auth.logout, { form: {} })
  } finally {
    clearSession()
  }
}
