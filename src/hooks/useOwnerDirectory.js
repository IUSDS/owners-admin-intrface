/**
 * An id → owner lookup, fetched once per page.
 *
 * Every payout payload identifies its owner by bare `owner_id` and never
 * carries a name, so a payout list rendered straight from the API is a column
 * of UUIDs. There is no bulk name-lookup endpoint, so this pulls one page of
 * owners (the list endpoint's own `limit`) and indexes it.
 *
 * `resolve(id)` degrades honestly: an owner outside the fetched page — or an
 * owner that has since been deleted — returns a shortened id rather than a
 * fabricated name, and `known` reports whether the lookup actually succeeded so
 * callers can link or not link accordingly.
 */
import { useCallback, useMemo } from 'react'
import { listOwners } from '../api/owners.js'
import useAsync from './useAsync.js'

export default function useOwnerDirectory({ limit = 200 } = {}) {
  const fetcher = useCallback(() => listOwners({ page: 1, limit }), [limit])
  const { data, loading, error } = useAsync(fetcher, null)

  const byId = useMemo(() => {
    const map = new Map()
    for (const o of data?.owners ?? []) map.set(o.id, o)
    return map
  }, [data])

  const resolve = useCallback(
    (id) => {
      if (!id) return { id: null, name: '—', known: false }
      const owner = byId.get(id)
      if (owner) return { id, name: owner.name, known: true, owner }
      return { id, name: `${String(id).slice(0, 8)}…`, known: false }
    },
    [byId]
  )

  return { resolve, byId, loading, error, owners: data?.owners ?? [] }
}
