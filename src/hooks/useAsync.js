/**
 * useAsync — the fetch-on-mount pattern used across the admin pages, factored
 * into one hook so the alive-flag bookkeeping isn't copy-pasted per page.
 *
 *   const { data, loading, error, reload, setData } = useAsync(listTourPricing, [])
 *
 * `fn` must be stable (wrap it in useCallback) — it is the effect's dependency.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

export default function useAsync(fn, initialData = null, { enabled = true } = {}) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Guards a late response from a superseded request overwriting fresh state.
  const runIdRef = useRef(0)

  useEffect(() => {
    if (!enabled) return
    const runId = ++runIdRef.current
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')

    Promise.resolve()
      .then(fn)
      .then((res) => {
        if (alive && runId === runIdRef.current) setData(res)
      })
      .catch((err) => {
        if (alive && runId === runIdRef.current) setError(err?.message || 'Something went wrong.')
      })
      .finally(() => {
        if (alive && runId === runIdRef.current) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [fn, reloadKey, enabled])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  return { data, loading, error, reload, setData, setError }
}
