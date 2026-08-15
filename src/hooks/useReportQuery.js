/**
 * One report fetch, with its pagination.
 *
 * Every tab needs the same four things — fetch on filter change, page with
 * `limit`/`offset`, reset to page 1 when the filters move, and report which
 * filters the server ignored — so they live here once rather than seven times.
 *
 * The offset is component state rather than a URL param on purpose: it belongs
 * to one report at one grain. Carrying `offset=200` from a 400-booking earnings
 * report onto a 2-row source comparison would land on an empty page, and the
 * shared filter bar is the thing that's meant to travel between tabs, not the
 * scroll position through one of them.
 */
import { useCallback, useMemo, useState } from 'react'
import useAsync from './useAsync.js'
import { fetchReport } from '../api/reports.js'

export default function useReportQuery(reportKey, { filters, signature, pageSize = 50, enabled = true }) {
  // Paired with the signature so a filter change resets the page during render,
  // with no effect and no flash of the old page's offset.
  const [paging, setPaging] = useState({ signature, offset: 0 })
  const offset = paging.signature === signature ? paging.offset : 0

  const fetcher = useCallback(
    () => fetchReport(reportKey, filters, { limit: pageSize, offset }),
    [reportKey, filters, pageSize, offset]
  )

  const { data, loading, error, reload } = useAsync(fetcher, null, { enabled })

  const goto = useCallback(
    (nextOffset) => setPaging({ signature, offset: Math.max(0, nextOffset) }),
    [signature]
  )

  const pagination = useMemo(() => {
    const total = data?.total ?? 0
    const loaded = data?.rows?.length ?? 0
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const page = Math.floor(offset / pageSize) + 1
    return {
      total,
      totalPages,
      page,
      offset,
      pageSize,
      from: total === 0 ? 0 : offset + 1,
      to: offset + loaded,
      canPrev: offset > 0,
      // `total` is the server's count for the whole filtered set, so it decides
      // whether another page exists — not the length of the one we just got.
      canNext: offset + loaded < total,
      next: () => goto(offset + pageSize),
      prev: () => goto(offset - pageSize),
    }
  }, [data, offset, pageSize, goto])

  return {
    data,
    rows: data?.rows ?? [],
    summary: data?.summary ?? null,
    /** Filters we sent that the response's own `filters` echo says were ignored. */
    unapplied: data?.unapplied ?? [],
    loading,
    error,
    reload,
    pagination,
  }
}
