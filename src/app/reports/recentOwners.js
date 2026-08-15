/**
 * Recently-viewed owners, for the reports picker.
 *
 * Reporting is repetitive work on a handful of owners — the same month-end
 * check, the same disputed booking — so getting back to the last few is worth a
 * shortcut. Mirrors the snapshot lookup screen's recent list.
 *
 * Storage failures are swallowed: a private-mode browser should lose the
 * shortcut, not the page.
 */
const RECENT_KEY = 'kokomo.admin.recentReportOwners'
const MAX_RECENT = 5

export function readRecentOwners() {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((o) => o && o.id && o.name) : []
  } catch {
    return []
  }
}

export function rememberReportOwner(owner) {
  if (!owner?.id) return
  try {
    const entry = { id: owner.id, name: owner.name, company: owner.company || '' }
    const next = [entry, ...readRecentOwners().filter((o) => o.id !== owner.id)].slice(0, MAX_RECENT)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // Storage unavailable — recents just won't persist.
  }
}
