/**
 * "How a booking is calculated" — the waterfall, with the *current* rule values
 * substituted in and a sample base rate you can type into.
 *
 * This is the highest-leverage element in the module: it makes rule editing
 * safe, because the admin sees the shape of the consequence before touching
 * anything.
 *
 * It is an ILLUSTRATION and says so. It deliberately omits terms the client
 * cannot know (per-booking fuel gallons, ledger expenses, booking-level
 * discounts and overrides), and it is never rendered near real booking figures
 * or used to validate them. The server is the source of truth.
 */
import { useMemo, useState } from 'react'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { formatMoney, formatPercentValue, parseDecimal } from '../../../lib/money.js'
import { simulate } from './simulate.js'

function Row({ label, formula, amount, negative, subtotal, highlight, unknown }) {
  return (
    <div
      className={[
        'flex items-center justify-between gap-4 py-2.5',
        highlight
          ? 'mt-1 pt-3 border-t-2 border-navy/50'
          : subtotal
            ? 'border-b border-divider-blue'
            : 'border-b border-divider-blue/40',
      ].join(' ')}
    >
      <div className="min-w-0">
        <div
          className={[
            'text-sm',
            highlight || subtotal ? 'text-navy font-semibold' : 'text-text-slate',
          ].join(' ')}
        >
          {label}
        </div>
        {formula && <div className="text-[11px] text-text-muted mt-0.5">{formula}</div>}
      </div>
      <span
        className={[
          'tabular-nums shrink-0',
          highlight ? 'text-navy font-bold text-lg' : subtotal ? 'text-navy font-semibold' : 'text-text-slate font-medium',
          negative ? '!text-status-offline' : '',
          unknown ? '!text-text-placeholder !font-normal text-sm' : '',
        ].join(' ')}
      >
        {amount}
      </span>
    </div>
  )
}

export default function CalculationExplainer({ rules }) {
  const [open, setOpen] = useState(true)
  const [sample, setSample] = useState('1000')

  const baseRate = parseDecimal(sample) ?? 0
  const s = useMemo(() => simulate(rules, baseRate), [rules, baseRate])

  const missing = (v, name) => (v == null ? `${name} rule not set or inactive` : null)
  const notes = [
    missing(s.discountPct, 'Discount'),
    missing(s.processingPct, 'Processing fee'),
    missing(s.kokomoPct, 'Kokomo share'),
  ].filter(Boolean)

  return (
    <Card className="mb-4">
      <CardHeader
        title="How a booking is calculated"
        subtitle="Your current rules, applied to a sample booking."
        action={
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex items-center gap-1 text-sm text-link font-medium hover:text-navy rounded-lg px-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
          >
            {open ? 'Hide' : 'Show'}
            <Icon name="chevronDown" size={14} className={open ? 'rotate-180' : ''} />
          </button>
        }
      />

      {open && (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          <div>
            <NumberField
              label="Sample base rate"
              unit="currency"
              min={0}
              value={sample}
              onChange={setSample}
              hint="Change this to see how the rules play out."
            />

            <div className="mt-4 rounded-xl bg-hero text-white px-4 py-3.5">
              <div className="text-[11px] uppercase tracking-wide text-white/75">
                Amount owed to owner
              </div>
              <div className="text-2xl font-bold tabular-nums mt-0.5">
                {formatMoney(s.ownerNet)}
              </div>
              <div className="text-[11px] text-white/75 mt-1">
                {baseRate > 0
                  ? `${((s.ownerNet / baseRate) * 100).toFixed(1)}% of the base rate`
                  : 'Enter a base rate'}
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-shell/70 border border-divider-blue/60 px-3 py-2.5">
              <Icon name="info" size={14} className="text-navy shrink-0 mt-0.5" />
              <p className="text-[11px] text-text-slate leading-relaxed">
                <span className="font-semibold">Illustration only.</span> Fuel and ledger
                expenses vary per booking and are excluded, as are booking-level discounts
                and per-booking overrides. The server is the source of truth for real
                payouts.
              </p>
            </div>

            <div className="mt-2 flex items-start gap-2 rounded-xl bg-shell/70 border border-divider-blue/60 px-3 py-2.5">
              <Icon name="info" size={14} className="text-navy shrink-0 mt-0.5" />
              <p className="text-[11px] text-text-slate leading-relaxed">
                A booking&rsquo;s own <span className="font-semibold">discount percentage
                wins</span> over this default. The order is: booking discount → booking
                override → this rule → 0%.
              </p>
            </div>
          </div>

          <div>
            <Row label="Base rate" amount={formatMoney(s.base)} />
            <Row
              label="Discount"
              formula={
                s.discountPct != null
                  ? `${formatPercentValue(s.discountPct)} of base rate`
                  : 'no active discount rule'
              }
              amount={s.discount ? `− ${formatMoney(s.discount)}` : formatMoney(0)}
              negative={s.discount > 0}
            />
            <Row label="Net base rate" amount={formatMoney(s.net)} subtotal />

            {/* Direct costs → owner gross */}
            <Row
              label="Processing fee"
              formula={
                s.processingPct != null
                  ? `${formatPercentValue(s.processingPct)} of net base rate`
                  : 'no active processing-fee rule'
              }
              amount={s.processing ? `− ${formatMoney(s.processing)}` : formatMoney(0)}
              negative={s.processing > 0}
            />
            <Row
              label="Staff cost"
              formula={s.staff != null ? 'flat crew cost' : 'no active staff rule'}
              amount={s.staff ? `− ${formatMoney(s.staff)}` : formatMoney(0)}
              negative={(s.staff ?? 0) > 0}
            />
            <Row
              label="Incidentals"
              formula={s.incidentals != null ? 'flat allowance' : 'no active incidentals rule'}
              amount={s.incidentals ? `− ${formatMoney(s.incidentals)}` : formatMoney(0)}
              negative={(s.incidentals ?? 0) > 0}
            />
            <Row
              label="Owner gross"
              formula="revenue after direct costs"
              amount={formatMoney(s.ownerGross)}
              subtotal
            />

            {/* Share, then reimbursements → amount owed */}
            <Row
              label="Kokomo share"
              formula={
                s.kokomoPct != null
                  ? `${formatPercentValue(s.kokomoPct)} of net base rate`
                  : 'no active revenue-share rule'
              }
              amount={s.kokomo ? `− ${formatMoney(s.kokomo)}` : formatMoney(0)}
              negative={s.kokomo > 0}
            />
            <Row
              label="Marina reimbursement"
              formula={s.marina != null ? 'paid back to the owner' : 'no active marina rule'}
              amount={s.marina ? `+ ${formatMoney(s.marina)}` : formatMoney(0)}
            />
            <Row
              label="Fuel reimbursement"
              formula="fuel price × the booking's gallons"
              amount="varies per booking"
              unknown
            />
            <Row
              label="Ledger expenses"
              formula="from the booking's expense ledger"
              amount="varies per booking"
              unknown
            />
            <Row label="Amount owed to owner" amount={formatMoney(s.ownerNet)} highlight />

            {notes.length > 0 && (
              <div className="mt-3 text-xs text-status-trip flex items-start gap-1.5">
                <Icon name="warning" size={13} className="shrink-0 mt-0.5" />
                <span>{notes.join(' · ')} — treated as zero above.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}
