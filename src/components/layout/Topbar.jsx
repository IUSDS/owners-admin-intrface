import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../ui/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { initials } from '../../lib/format.js'

export default function Topbar() {
  const [open, setOpen] = useState(false)
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  const displayName = admin?.name || admin?.username || 'Admin'

  async function handleSignOut() {
    setOpen(false)
    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="h-16 bg-white/80 backdrop-blur border-b border-divider-blue px-6 flex items-center gap-4 sticky top-0 z-10">
      <div className="flex-1 max-w-xl">
        <div className="relative">
          <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search owners, yachts, bookings…"
            className="w-full h-10 pl-10 pr-3 rounded-xl bg-chip border border-transparent focus:outline-none focus:border-border-blue text-sm text-text-slate placeholder:text-text-placeholder"
          />
        </div>
      </div>

      <button className="relative h-10 w-10 rounded-full bg-chip text-navy hover:bg-card-tint-hi flex items-center justify-center">
        <Icon name="bell" size={20} />
        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-notify-dot" />
      </button>

      <div className="relative">
        <button
          onClick={() => setOpen(v => !v)}
          className="flex items-center gap-2 h-10 pl-1 pr-3 rounded-full bg-chip hover:bg-card-tint-hi"
        >
          <span className="h-8 w-8 rounded-full bg-hero text-white text-sm font-semibold flex items-center justify-center">
            {initials(displayName)}
          </span>
          <span className="text-sm font-medium text-navy">{displayName}</span>
          <Icon name="chevronDown" size={16} className="text-text-muted" />
        </button>
        {open && (
          <div className="absolute right-0 top-12 w-48 bg-white border border-divider-blue rounded-2xl shadow-elev p-2 text-sm">
            <button className="w-full text-left px-3 h-9 rounded-lg hover:bg-chip text-text-slate flex items-center gap-2">
              <Icon name="settings" size={16} /> Account
            </button>
            <button
              onClick={handleSignOut}
              className="w-full text-left px-3 h-9 rounded-lg hover:bg-chip text-text-slate flex items-center gap-2"
            >
              <Icon name="logout" size={16} /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
