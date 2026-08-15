/**
 * Shared finance configuration.
 *
 * GET /admin/financial-rules/ returns the rules *and* the active fuel settings
 * in one payload, so a single fetch seeds every finance surface: the tabs, the
 * live config strip, and the per-booking override editor (which needs the rule
 * vocabulary and the global values to show "global vs override").
 *
 * Also owns the recompute-staleness signal. The API exposes no last-recompute
 * timestamp, so we record ours locally and label it as such everywhere it is
 * shown — implying server knowledge we don't have would be worse than useless.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { listFinancialRules } from '../api/finance.js'

const FinanceConfigContext = createContext(null)

const LAST_RECOMPUTE_KEY = 'kokomo.admin.lastRecomputeAt'

function readLastRecompute() {
  try {
    return localStorage.getItem(LAST_RECOMPUTE_KEY) || null
  } catch {
    return null
  }
}

export function FinanceConfigProvider({ children }) {
  const [rules, setRules] = useState([])
  const [fuelSettings, setFuelSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [lastRecomputeAt, setLastRecomputeAt] = useState(readLastRecompute)

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')

    listFinancialRules()
      .then((res) => {
        if (!alive) return
        setRules(res.rules)
        setFuelSettings(res.fuelSettings)
      })
      .catch((err) => {
        if (alive) setError(err?.message || 'Failed to load financial rules.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [reloadKey])

  /** Refetch rules + fuel after any write. */
  const invalidate = useCallback(() => setReloadKey((k) => k + 1), [])

  /** Record that a recompute just ran (locally — the API offers no such field). */
  const markRecomputed = useCallback(() => {
    const now = new Date().toISOString()
    try {
      localStorage.setItem(LAST_RECOMPUTE_KEY, now)
    } catch {
      // Private browsing / storage disabled — the banner just stays on.
    }
    setLastRecomputeAt(now)
  }, [])

  /** Most recent rule change across the whole rule set. */
  const lastRuleChangeAt = useMemo(() => {
    const times = rules.map((r) => r.updatedAt).filter(Boolean).map((t) => new Date(t.replace(' ', 'T')))
    const valid = times.filter((d) => !Number.isNaN(d.getTime()))
    if (valid.length === 0) return null
    return new Date(Math.max(...valid)).toISOString()
  }, [rules])

  /**
   * Client-side staleness heuristic: have rules changed since we last recorded
   * a recompute? Config edits are not retroactive, so this is the difference
   * between "the rules say 20%" and "your bookings were paid at 20%".
   */
  const staleRules = useMemo(() => {
    if (!lastRuleChangeAt) return []
    if (!lastRecomputeAt) return rules
    const since = new Date(lastRecomputeAt)
    return rules.filter((r) => {
      if (!r.updatedAt) return false
      const d = new Date(r.updatedAt.replace(' ', 'T'))
      return !Number.isNaN(d.getTime()) && d > since
    })
  }, [rules, lastRuleChangeAt, lastRecomputeAt])

  const value = useMemo(
    () => ({
      rules,
      fuelSettings,
      setFuelSettings,
      loading,
      error,
      invalidate,
      lastRecomputeAt,
      markRecomputed,
      lastRuleChangeAt,
      staleRules,
      isStale: staleRules.length > 0,
      /** Look up the live global value backing a rule_key (for override diffs). */
      ruleByKey: (key) => rules.find((r) => r.key === key) || null,
    }),
    [
      rules,
      fuelSettings,
      loading,
      error,
      invalidate,
      lastRecomputeAt,
      markRecomputed,
      lastRuleChangeAt,
      staleRules,
    ]
  )

  return <FinanceConfigContext.Provider value={value}>{children}</FinanceConfigContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFinanceConfig() {
  const ctx = useContext(FinanceConfigContext)
  if (!ctx) throw new Error('useFinanceConfig must be used within a FinanceConfigProvider')
  return ctx
}

/**
 * Optional variant for surfaces outside the finance routes (the booking detail
 * page) that can benefit from the shared config but must not crash without it.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalFinanceConfig() {
  return useContext(FinanceConfigContext)
}
