/**
 * Recompute console — the three scopes in one place, ordered by blast radius.
 *
 * Config edits are not retroactive; this is where they get applied to saved
 * booking snapshots.
 */
import { useCallback, useState } from 'react'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Combobox } from '../../../components/ui/Dropdown.jsx'
import RecomputeDialog from './RecomputeDialog.jsx'
import RecomputeResult from './RecomputeResult.jsx'
import StalenessBanner from '../StalenessBanner.jsx'
import { listOwners } from '../../../api/owners.js'
import { useFinanceConfig } from '../../../context/FinanceConfigContext.jsx'
import { formatDateTime, initials } from '../../../lib/format.js'

export default function RecomputeTab() {
  const { lastRecomputeAt } = useFinanceConfig()

  const [dialog, setDialog] = useState(null) // null | { scope, ownerId, ownerName, bookingId }
  const [lastResult, setLastResult] = useState(null)
  const [ownerSel, setOwnerSel] = useState(null)
  const [bookingId, setBookingId] = useState('')

  const ownerFetcher = useCallback(
    (q) =>
      listOwners({ search: q, limit: 8 }).then((res) =>
        res.owners.map((o) => ({
          value: o.id,
          label: o.name,
          hint: o.email,
          color: o.avatarColor,
        }))
      ),
    []
  )

  return (
    <div className="space-y-4">
      <StalenessBanner />

      <Card>
        <CardHeader
          title="Why recompute"
          subtitle="Changing a rule, a fuel price or an override does not touch existing bookings."
        />
        <p className="text-sm text-text-slate">
          Every booking stores a saved finance snapshot. Recomputing recalculates those
          snapshots using the current rules, the current fuel price, and any per-booking
          overrides. Until you do, reports and payouts reflect the configuration as it was
          when each booking was last computed.
        </p>
        <div className="mt-3 text-xs text-text-muted flex items-center gap-1.5">
          <Icon name="info" size={13} />
          {lastRecomputeAt
            ? `Last recompute from this browser: ${formatDateTime(lastRecomputeAt)}`
            : 'No recompute has been run from this browser.'}
          {' · recorded locally — the API does not expose a last-recompute time'}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Booking scope */}
        <Card className="flex flex-col h-full">
          <CardHeader title="One booking" subtitle="Smallest scope — a single snapshot." />
          <Input
            label="Booking number"
            placeholder="e.g. 276190709"
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
          />
          <div className="mt-auto pt-3">
            <Button
              variant="secondary"
              className="w-full"
              disabled={!bookingId.trim()}
              onClick={() => setDialog({ scope: 'booking', bookingId: bookingId.trim() })}
            >
              <Icon name="refresh" size={16} /> Recompute booking
            </Button>
          </div>
        </Card>

        {/* Owner scope */}
        <Card className="flex flex-col h-full">
          <CardHeader title="One owner" subtitle="Every booking on that owner's yachts." />
          <Combobox
            label="Owner"
            value={ownerSel}
            onSelect={setOwnerSel}
            onClear={() => setOwnerSel(null)}
            fetcher={ownerFetcher}
            placeholder="Search an owner by name…"
            renderOption={(opt) => (
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-7 w-7 rounded-full text-white text-[10px] font-semibold flex items-center justify-center shrink-0"
                  style={{ background: opt.color }}
                >
                  {initials(opt.label)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm">{opt.label}</span>
                  <span className="block truncate text-xs text-text-muted">{opt.hint}</span>
                </span>
              </span>
            )}
          />
          <div className="mt-auto pt-3">
            <Button
              variant="secondary"
              className="w-full"
              disabled={!ownerSel}
              onClick={() =>
                setDialog({
                  scope: 'owner',
                  ownerId: ownerSel.value,
                  ownerName: ownerSel.label,
                })
              }
            >
              <Icon name="refresh" size={16} /> Recompute owner
            </Button>
          </div>
        </Card>

        {/* Global scope */}
        <Card className="flex flex-col h-full border-status-offline/30">
          <CardHeader
            title="Everything"
            subtitle="Every booking of every active owner."
            action={
              <Badge variant="danger">
                <Icon name="warning" size={11} /> High impact
              </Badge>
            }
          />
          <p className="text-sm text-text-slate">
            Overwrites every saved snapshot in the system. Cannot be undone, and can take a
            while on a large dataset.
          </p>
          <div className="mt-auto pt-3">
            <Button
              variant="danger"
              className="w-full"
              onClick={() => setDialog({ scope: 'all' })}
            >
              <Icon name="refresh" size={16} /> Recompute everything
            </Button>
          </div>
        </Card>
      </div>

      {lastResult && (
        <Card>
          <CardHeader title="Last run" subtitle="Result of the most recent recompute in this session." />
          <RecomputeResult result={lastResult} />
        </Card>
      )}

      {dialog && (
        <RecomputeDialog
          open
          scope={dialog.scope}
          ownerId={dialog.ownerId}
          ownerName={dialog.ownerName}
          bookingId={dialog.bookingId}
          onClose={() => setDialog(null)}
          onDone={setLastResult}
        />
      )}
    </div>
  )
}
