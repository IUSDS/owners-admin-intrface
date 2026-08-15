/**
 * Central API client.
 *
 * Every request in the app goes through here so that:
 *  - the base URL is resolved from config in one place,
 *  - the bearer access token is attached automatically,
 *  - request/response encoding (JSON or form-urlencoded) is consistent,
 *  - errors surface as a single ApiError shape,
 *  - a 401 clears the stored session (expired/invalid token).
 */
import { config } from '../config/env.js'
import { getToken, clearSession } from '../lib/session.js'

export class ApiError extends Error {
  constructor(message, { status, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

function buildUrl(path, query) {
  const base = /^https?:\/\//i.test(path)
    ? path
    : `${config.apiBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`

  if (!query) return base
  const params = new URLSearchParams()
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.append(k, v)
  })
  const qs = params.toString()
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base
}

function encodeForm(obj) {
  const params = new URLSearchParams()
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null) params.append(k, v)
  })
  return params.toString()
}

/**
 * Core request.
 * @param {string} path      endpoint path (from endpoints registry)
 * @param {object} options
 * @param {string} [options.method='GET']
 * @param {object} [options.query]  object appended as URL query string
 * @param {object} [options.json]   body sent as application/json
 * @param {object} [options.form]   body sent as x-www-form-urlencoded
 * @param {FormData} [options.multipart]  body sent as multipart/form-data
 * @param {boolean} [options.auth=true]  attach bearer token if available
 */
export async function request(path, options = {}) {
  const { method = 'GET', query, json, form, multipart, auth = true, headers = {} } = options

  const finalHeaders = { Accept: 'application/json', ...headers }
  let body

  if (multipart !== undefined) {
    // Let the browser set Content-Type (with the multipart boundary).
    body = multipart
  } else if (form !== undefined) {
    finalHeaders['Content-Type'] = 'application/x-www-form-urlencoded'
    body = encodeForm(form)
  } else if (json !== undefined) {
    finalHeaders['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  }

  if (auth) {
    const token = getToken()
    if (token) finalHeaders['Authorization'] = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(buildUrl(path, query), { method, headers: finalHeaders, body })
  } catch (err) {
    throw new ApiError('Network error — is the backend reachable?', {
      status: 0,
      data: { cause: err?.message },
    })
  }

  // Parse response body (JSON when possible, else text).
  const contentType = res.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null)

  if (!res.ok) {
    if (res.status === 401) clearSession()
    const message =
      (payload && (payload.message || payload.detail)) ||
      `Request failed (${res.status})`
    throw new ApiError(message, { status: res.status, data: payload })
  }

  return payload
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, opts) => request(path, { ...opts, method: 'POST' }),
  put: (path, opts) => request(path, { ...opts, method: 'PUT' }),
  patch: (path, opts) => request(path, { ...opts, method: 'PATCH' }),
  delete: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
}

export default api
