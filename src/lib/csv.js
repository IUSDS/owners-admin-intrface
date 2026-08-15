/**
 * CSV assembly and download.
 *
 * The reports API takes a `format` parameter and every documented curl passes
 * `format=json`, which strongly implies a server-side exporter exists — but no
 * other value is documented (plan Q64). Rather than ship a download button that
 * might return JSON with a .csv name, export is assembled here from rows the
 * client has already fetched and verified. When Q64 lands, the only change is
 * where the text comes from; `downloadFile` stays.
 *
 * Excel is the destination in practice, which drives two of the rules below.
 */

/**
 * Quote one field.
 *
 * A leading `=`, `+`, `-` or `@` makes Excel treat the cell as a formula, so
 * those are prefixed with a tab — the standard mitigation that survives a round
 * trip without changing the visible value. Booking ids and expense items are
 * free text from elsewhere in the system, so this is not hypothetical.
 *
 * **Plain numbers are exempt**, negatives included. A ledger delta of `-8726`
 * or a debit of `-20.00` is not a formula, and tab-prefixing it turns the cell
 * into text — at which point the column silently stops summing, which is the
 * one thing a finance export must not do.
 */
const NUMERIC = /^-?\d+(\.\d+)?$/

function escapeField(value) {
  if (value == null) return ''
  let s = String(value)
  if (/^[=+\-@]/.test(s) && !NUMERIC.test(s)) s = `\t${s}`
  return /[",\n\r\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * Rows + column descriptors → CSV text.
 *
 * @param {object[]} rows
 * @param {{header: string, value: (row) => unknown}[]} columns
 *
 * Values are written unformatted (raw numbers, not "$1,253.30") so the file is
 * arithmetic-ready. Presentation belongs on screen, not in an export someone is
 * about to sum.
 */
export function toCsv(rows = [], columns = []) {
  const head = columns.map((c) => escapeField(c.header)).join(',')
  const body = rows.map((row) => columns.map((c) => escapeField(c.value(row))).join(','))
  return [head, ...body].join('\r\n')
}

/**
 * Trigger a browser download.
 *
 * A BOM is prepended for CSV so Excel reads the file as UTF-8 — without it,
 * owner names with accents arrive mangled.
 */
export function downloadFile(filename, text, mime = 'text/csv;charset=utf-8') {
  // Escaped rather than literal: an invisible U+FEFF in source is the kind of
  // character that gets silently stripped by an editor or a merge.
  const bom = mime.startsWith('text/csv') ? '\uFEFF' : ''
  const blob = new Blob([bom, text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** "kokomo-earnings-testboatowner-2026-08-07.csv" — safe on every filesystem. */
export function csvFilename(parts = []) {
  const slug = parts
    .filter(Boolean)
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'report'}.csv`
}
