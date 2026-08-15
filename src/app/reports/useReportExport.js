/**
 * CSV export for a report tab.
 *
 * The export covers the WHOLE filtered set, not the visible page — it walks
 * `offset` until the server's own `total` is satisfied. An export that quietly
 * contains only the first 50 of 400 bookings is worse than no export: the file
 * looks complete, and whoever receives it has no way to tell.
 *
 * When the walk hits its safety cap the toast says the file is partial and by
 * how much. Nothing is silently truncated.
 *
 * Server-side `format=csv` is undocumented (plan Q64); when it is confirmed the
 * only change here is where `text` comes from.
 */
import { useCallback, useState } from 'react'
import { useToast } from '../../components/ui/Toast.jsx'
import { fetchAllReportRows } from '../../api/reports.js'
import { csvFilename, downloadFile, toCsv } from '../../lib/csv.js'

export default function useReportExport({ reportKey, filters, columns, name, noun = 'rows' }) {
  const toast = useToast()
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(null)

  const run = useCallback(async () => {
    setExporting(true)
    setProgress(null)
    try {
      const { rows, total, truncated } = await fetchAllReportRows(reportKey, filters, {
        onProgress: (loaded, count) => setProgress(count ? `${loaded}/${count}` : `${loaded}`),
      })

      if (rows.length === 0) {
        toast.info('Nothing to export', `This report returned no ${noun} for the current filters.`)
        return
      }

      const dateRange = [filters.startDate, filters.endDate].filter(Boolean).join('_to_')
      downloadFile(csvFilename(['kokomo', name, dateRange]), toCsv(rows, columns))

      if (truncated) {
        toast.warn(
          'Export is partial',
          `The file contains the first ${rows.length} of ${total} ${noun}. Narrow the date range to export the rest.`
        )
      } else {
        toast.success('Export ready', `${rows.length} ${noun} downloaded as CSV.`)
      }
    } catch (err) {
      toast.error('Export failed', err?.message || 'The report could not be downloaded.')
    } finally {
      setExporting(false)
      setProgress(null)
    }
  }, [reportKey, filters, columns, name, noun, toast])

  return { exporting, progress, run }
}
