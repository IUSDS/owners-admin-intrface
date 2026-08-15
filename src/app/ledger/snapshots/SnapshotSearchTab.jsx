/**
 * Snapshot search — "a single feature with multiple details when a user
 * searches for a booking ID."
 *
 * This is intentionally a search, not a list: there is no endpoint for "every
 * snapshot", only "the snapshot for booking X". Submitting navigates to a real,
 * shareable URL rather than rendering the result inline, so a snapshot can be
 * linked straight to whoever needs to see it.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'

const RECENT_KEY = 'kokomo.admin.recentSnapshotLookups'
const MAX_RECENT = 6

function readRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function pushRecent(bookingId) {
  try {
    const next = [bookingId, ...readRecent().filter((id) => id !== bookingId)].slice(0, MAX_RECENT)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // Storage unavailable — recent lookups just won't persist this session.
  }
}

export default function SnapshotSearchTab() {
  const navigate = useNavigate()
  const [bookingId, setBookingId] = useState('')
  const [recent] = useState(readRecent)

  function go(id) {
    const trimmed = String(id).trim()
    if (!trimmed) return
    pushRecent(trimmed)
    navigate(`/ledger/snapshots/${trimmed}`)
  }

  function onSubmit(e) {
    e.preventDefault()
    go(bookingId)
  }

  return (
    <div className="max-w-xl mx-auto py-10">
      <Card className="text-center">
        <div className="h-14 w-14 rounded-full bg-chip text-navy flex items-center justify-center mx-auto mb-4">
          <Icon name="chart" size={26} />
        </div>
        <h2 className="text-lg font-semibold text-navy">Look up a booking's snapshot</h2>
        <p className="text-sm text-text-muted mt-1 mb-5">
          See the saved finance calculation for one booking, and what changed since it was last
          recomputed.
        </p>

        <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Icon
              name="search"
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              placeholder="Booking ID, e.g. 879992091613423040"
              inputMode="numeric"
              autoFocus
              className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-divider-blue text-sm text-text-slate placeholder:text-text-placeholder focus:outline-none focus:border-border-blue"
            />
          </div>
          <Button type="submit" variant="primary" disabled={!bookingId.trim()}>
            <Icon name="chevronRight" size={16} /> View snapshot
          </Button>
        </form>

        <div aria-live="polite" className="sr-only">
          {bookingId.trim() ? `Ready to look up booking ${bookingId.trim()}` : ''}
        </div>
      </Card>

      {recent.length > 0 && (
        <div className="mt-5">
          <div className="text-xs font-medium text-text-muted mb-2">Recent lookups</div>
          <div className="flex flex-wrap gap-2">
            {recent.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-chip text-navy text-xs font-mono hover:bg-card-tint-hi transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
              >
                <Icon name="clock" size={12} className="text-text-muted" />
                {id}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
