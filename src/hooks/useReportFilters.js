/**
 * The report filter set, owned by the URL.
 *
 * The seven reports take almost the same filters, and making an admin re-enter
 * "1 Jul – 1 Aug, Rally Point, KYC" on every tab would be the worst thing this
 * module could do. So the filters live in the query string, which means:
 *   - they survive a tab switch, a refresh and the back button,
 *   - a filtered report is a link someone can paste into Slack,
 *   - every tab reads the same source without any context plumbing.
 *
 * `ownerId` is deliberately NOT one of them — it is the route (`/reports/:ownerId`),
 * because it is what you navigated to, not something you filtered by.
 *
 * Reference: OwnersApp.doc/report_module_plan.md §3
 */
import { useCallback, useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { REPORT_FILTERS } from '../api/reports.js'

/** camelCase filter → its query-string key. Chosen to stay readable in a URL. */
const URL_KEY = {
  startDate: 'start',
  endDate: 'end',
  yachtId: 'yacht',
  bookingSource: 'source',
  bookingStatus: 'booking_status',
  category: 'category',
  entryType: 'entry_type',
  entryStatus: 'entry_status',
}

export const FILTER_KEYS = Object.keys(URL_KEY)

/** Human names, used by the "set but this report ignores it" notice. */
export const FILTER_LABELS = {
  startDate: 'From date',
  endDate: 'To date',
  yachtId: 'Yacht',
  bookingSource: 'Booking source',
  bookingStatus: 'Booking status',
  category: 'Category',
  entryType: 'Entry type',
  entryStatus: 'Entry status',
}

export const SOURCE_OPTIONS = [
  { value: '', label: 'Both sources' },
  { value: 'KYC', label: 'KYC — membership / points' },
  { value: 'KC', label: 'KC — charter' },
]

/**
 * Booking statuses seen in the reference payloads. The vocabulary is not
 * documented as a closed set and matching may be case-sensitive (plan Q66), so
 * a value the server doesn't recognise is caught by the `filters`-echo check
 * rather than by validation here.
 */
export const BOOKING_STATUS_OPTIONS = [
  { value: '', label: 'Any status' },
  { value: 'completed', label: 'Completed' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const ENTRY_TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'debit', label: 'Debit — reduces the owner' },
  { value: 'credit', label: 'Credit — increases the owner' },
]

export const ENTRY_STATUS_OPTIONS = [
  { value: '', label: 'All entries' },
  { value: 'active', label: 'Active' },
  { value: 'voided', label: 'Voided' },
]

// ---------------------------------------------------------------------------
// Date presets
// ---------------------------------------------------------------------------

/** Local-time YYYY-MM-DD, which is also what a native date input reads/writes. */
function isoDate(d) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const DATE_PRESETS = [
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-90', label: 'Last 90 days' },
  { value: 'ytd', label: 'Year to date' },
  { value: 'all', label: 'All time' },
]

/**
 * A preset → { startDate, endDate }.
 *
 * Both ends are sent as plain dates and assumed inclusive; whether the backend
 * agrees, and which timestamp it compares against, is plan Q65. `monthly-summary`
 * demonstrably buckets by `start_at`, so that is the working assumption.
 */
export function presetRange(preset, now = new Date()) {
  const y = now.getFullYear()
  const m = now.getMonth()
  switch (preset) {
    case 'this-month':
      return { startDate: isoDate(new Date(y, m, 1)), endDate: isoDate(new Date(y, m + 1, 0)) }
    case 'last-month':
      return { startDate: isoDate(new Date(y, m - 1, 1)), endDate: isoDate(new Date(y, m, 0)) }
    case 'last-90': {
      const from = new Date(now)
      from.setDate(from.getDate() - 89)
      return { startDate: isoDate(from), endDate: isoDate(now) }
    }
    case 'ytd':
      return { startDate: isoDate(new Date(y, 0, 1)), endDate: isoDate(now) }
    case 'all':
    default:
      return { startDate: '', endDate: '' }
  }
}

/** Which preset (if any) the current range corresponds to — for the active pill. */
export function detectPreset({ startDate, endDate }, now = new Date()) {
  if (!startDate && !endDate) return 'all'
  for (const p of DATE_PRESETS) {
    if (p.value === 'all') continue
    const r = presetRange(p.value, now)
    if (r.startDate === startDate && r.endDate === endDate) return p.value
  }
  return 'custom'
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export default function useReportFilters() {
  const { ownerId } = useParams()
  const [params, setParams] = useSearchParams()

  const filters = useMemo(() => {
    const next = { ownerId: ownerId || undefined }
    for (const key of FILTER_KEYS) next[key] = params.get(URL_KEY[key]) || ''
    return next
  }, [params, ownerId])

  /** Write several filters at once; empty values drop out of the URL. */
  const setMany = useCallback(
    (patch) => {
      const next = new URLSearchParams(params)
      for (const [key, value] of Object.entries(patch)) {
        const urlKey = URL_KEY[key]
        if (!urlKey) continue
        if (value) next.set(urlKey, value)
        else next.delete(urlKey)
      }
      setParams(next, { replace: true })
    },
    [params, setParams]
  )

  const setFilter = useCallback((key, value) => setMany({ [key]: value }), [setMany])

  const setPreset = useCallback(
    (preset) => setMany(presetRange(preset)),
    [setMany]
  )

  const clear = useCallback(() => {
    const next = new URLSearchParams(params)
    for (const key of FILTER_KEYS) next.delete(URL_KEY[key])
    setParams(next, { replace: true })
  }, [params, setParams])

  // Counts only what the admin actually chose — the owner comes from the route.
  const activeCount = FILTER_KEYS.filter((k) => filters[k]).length

  /** Does this report accept this filter? Drives the disabled-with-a-reason UI. */
  const supports = useCallback(
    (reportKey, filterKey) => (REPORT_FILTERS[reportKey] ?? []).includes(filterKey),
    []
  )

  /**
   * A stable string for the current filter set — used as a dependency so a
   * fetch re-runs when the filters change but not when the object identity does.
   */
  const signature = useMemo(
    () => FILTER_KEYS.map((k) => `${k}=${filters[k] ?? ''}`).join('&') + `&owner=${ownerId ?? ''}`,
    [filters, ownerId]
  )

  return { filters, setFilter, setMany, setPreset, clear, activeCount, supports, signature }
}
