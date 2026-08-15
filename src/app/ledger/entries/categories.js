/**
 * Ledger category + entry-kind helpers.
 *
 * `category` is free text, not an enum: the reference payload contains both
 * "Incidental" and "Incidentals" for the same concept, plus "Payout". So it
 * cannot drive a fixed dropdown, and it cannot be normalised on the way to the
 * server either — the raw string is always what we display and send back.
 *
 * Normalisation exists for exactly one purpose: grouping equivalent spellings
 * into a single facet chip so the filter row doesn't fragment.
 */

/**
 * Fold a category into a grouping key: casefolded, trimmed, de-pluralised.
 * "Incidentals" and "Incidental" → "incidental".
 */
export function categoryKey(category) {
  const s = String(category ?? '').trim().toLowerCase()
  if (!s) return ''
  return s.endsWith('s') && s.length > 3 ? s.slice(0, -1) : s
}

/**
 * Build facet chips from the loaded entries.
 * Label uses the most common raw spelling, so the UI mirrors the data rather
 * than imposing a vocabulary the backend doesn't have.
 */
export function buildCategoryFacets(entries = []) {
  const groups = new Map()

  for (const e of entries) {
    const key = categoryKey(e.category)
    if (!key) continue
    if (!groups.has(key)) groups.set(key, { key, count: 0, spellings: new Map() })
    const g = groups.get(key)
    g.count += 1
    g.spellings.set(e.category, (g.spellings.get(e.category) ?? 0) + 1)
  }

  return [...groups.values()]
    .map((g) => {
      const [label] = [...g.spellings.entries()].sort((a, b) => b[1] - a[1])[0]
      return { key: g.key, label, count: g.count, variants: [...g.spellings.keys()] }
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

/** Distinct raw category spellings, for the create form's suggestion list. */
export function knownCategories(entries = []) {
  return [...new Set(entries.map((e) => e.category).filter((c) => c && c !== '—'))].sort((a, b) =>
    a.localeCompare(b)
  )
}

// ---------------------------------------------------------------------------
// Entry semantics
// ---------------------------------------------------------------------------

/**
 * Signed effect on what the owner is owed.
 *
 * A debit reduces the owner's amount, a credit increases it. Storing that as a
 * sign is what lets the list show direction without relying on colour, and what
 * makes a column of mixed entries add up the way a person expects.
 */
export function signedAmount(entry) {
  const n = entry?.chargeableCost ?? 0
  return entry?.entryType === 'credit' ? n : -n
}

/** True for rows written by the recompute engine rather than by a person. */
export function isSystemEntry(entry) {
  return entry?.source === 'system'
}

export function isVoided(entry) {
  return entry?.status === 'voided'
}

/**
 * Suggested chargeable cost from base cost + markup, for the create/edit form.
 *
 * Confirmed with the backend team: this formula is purely a client-side
 * convenience default. The server stores `chargeable_cost` exactly as sent and
 * never derives it from `srq_cost`/`mark_up_percentage` — those two fields are
 * informational only. The admin can always override this suggestion.
 */
export function estimateChargeable(srqCost, markUpPercentage) {
  const base = Number(srqCost)
  if (!Number.isFinite(base)) return null
  const markup = Number(markUpPercentage)
  const pct = Number.isFinite(markup) ? markup : 0
  return Math.round(base * (1 + pct / 100) * 100) / 100
}
