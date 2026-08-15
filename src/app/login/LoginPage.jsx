import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Input } from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { config } from '../../config/env.js'

const HIGHLIGHTS = [
  { icon: 'anchor', short: 'Fleet', title: 'Fleet & owners', copy: 'Manage yachts and owner accounts' },
  { icon: 'calendar', short: 'Bookings', title: 'Charter bookings', copy: 'Oversee every reservation end to end' },
  { icon: 'chart', short: 'Finance', title: 'Finance & payouts', copy: 'Track earnings, ledgers and reports' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname || '/dashboard'

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ username, password })
      navigate(from, { replace: true })
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-5xl grid md:grid-cols-2 rounded-card-lg overflow-hidden shadow-elev bg-white">
      {/* Brand / hero panel */}
      <div className="relative hidden md:flex flex-col justify-between bg-hero text-white p-10 overflow-hidden">
        {/* Decorative concentric rings */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full border border-white/10" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-xl ring-1 ring-white/25">
              K
            </div>
            <div className="leading-tight">
              <div className="font-semibold text-lg">Kokomo</div>
              <div className="text-[10px] tracking-[0.25em] text-white/70 uppercase">Yacht Charters</div>
            </div>
          </div>

          <h2 className="mt-12 text-3xl font-bold leading-snug">
            The operations console<br />for your charter fleet.
          </h2>
          <p className="mt-3 text-sm text-white/75 max-w-xs">
            Sign in to manage owners, yachts, bookings and finances — all in one place.
          </p>

          <ul className="mt-10 space-y-4">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex items-start gap-3">
                <span className="mt-0.5 h-9 w-9 shrink-0 rounded-xl bg-white/15 flex items-center justify-center ring-1 ring-white/20">
                  <Icon name={h.icon} size={18} className="text-white" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{h.title}</span>
                  <span className="block text-xs text-white/65">{h.copy}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative pt-12 flex items-center gap-2 text-xs text-white/60">
          <Icon name="shield" size={14} className="text-white/70" />
          Secured admin access
        </div>

        {/* Decorative wave */}
        <svg
          className="pointer-events-none absolute bottom-0 left-0 w-full text-white/10"
          viewBox="0 0 400 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 40 C 60 10, 120 70, 200 40 S 340 10, 400 40 L400 80 L0 80 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* Mobile hero banner (desktop hero panel is hidden below md) */}
      <div className="md:hidden relative bg-hero text-white px-6 pt-9 pb-11 text-center overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -top-8 -left-20 h-44 w-44 rounded-full border border-white/10" />

        <div className="relative flex flex-col items-center">
          <div className="h-14 w-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-2xl ring-1 ring-white/25">
            K
          </div>
          <div className="mt-3 font-semibold text-lg leading-none">Kokomo</div>
          <div className="mt-1 text-[10px] tracking-[0.28em] text-white/70 uppercase">Yacht Charters</div>
          <p className="mt-3 text-xs text-white/75 max-w-[15rem]">
            The operations console for your charter fleet.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {HIGHLIGHTS.map((h) => (
              <span
                key={h.title}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 ring-1 ring-white/15 px-3 py-1.5 text-[11px] font-medium"
              >
                <Icon name={h.icon} size={13} className="text-white/80" />
                {h.short}
              </span>
            ))}
          </div>
        </div>

        <svg
          className="pointer-events-none absolute bottom-0 left-0 w-full text-white/10"
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 30 C 60 5, 120 55, 200 30 S 340 5, 400 30 L400 60 L0 60 Z" fill="currentColor" />
        </svg>
      </div>

      {/* Form panel */}
      <div className="p-8 sm:p-10 flex flex-col justify-center">
        <div className="mb-7 text-center md:text-left">
          <h1 className="text-2xl font-bold text-navy">Welcome back</h1>
          <p className="text-sm text-text-muted mt-1">Sign in to the operations console</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Username"
            type="text"
            autoComplete="username"
            placeholder="admin"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <div className="flex items-start gap-2 text-xs text-status-offline bg-status-offline/10 border border-status-offline/20 rounded-xl px-3 py-2">
              <Icon name="warning" size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div className="mt-8 flex items-center justify-between text-[11px] text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-status-available" />
            {config.appEnv}
          </span>
          <span className="truncate max-w-[60%] text-right text-text-placeholder">{config.apiBaseUrl}</span>
        </div>
      </div>
    </div>
  )
}
