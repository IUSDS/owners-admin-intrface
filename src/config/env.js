/**
 * Central runtime configuration.
 *
 * All environment-specific values are read from Vite env variables in ONE
 * place so the rest of the app never touches `import.meta.env` directly.
 * Values come from `.env.development` / `.env.staging` / `.env.production`
 * (see `.env.example`), selected by the Vite `--mode` at build/dev time.
 */

const APP_ENV = import.meta.env.VITE_APP_ENV ?? 'local'

// Normalise: strip any trailing slash so path joins stay predictable.
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export const config = {
  appEnv: APP_ENV,
  apiBaseUrl: API_BASE_URL,
  isLocal: APP_ENV === 'local',
  isStaging: APP_ENV === 'staging',
  isProduction: APP_ENV === 'production',
  // localStorage key under which the admin session (token + admin) is stored.
  sessionStorageKey: 'kokomo.admin.session',
}

export default config
