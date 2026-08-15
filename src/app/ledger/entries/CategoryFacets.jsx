/**
 * Category facet chips.
 *
 * The API doc lists seven kinds of entry (manual expenses, incidentals, fuel
 * adjustments, staff-cost / processing-fee / revenue-share changes, payout
 * changes) but `category` is free text, so there is no enum to build a dropdown
 * from. Facets derived from the live data are both truthful and more navigable
 * than a seven-item select nobody opens.
 */
import Icon from '../../../components/ui/Icon.jsx'

export default function CategoryFacets({ facets = [], selected = '', onSelect, total = 0 }) {
  if (facets.length === 0) return null

  const chip = (active) =>
    [
      'inline-flex items-center gap-1.5 h-8 px-3  rounded-full text-xs font-medium transition-colors',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
      active
        ? 'bg-navy-btn text-white'
        : 'bg-chip text-navy hover:bg-card-tint-hi',
    ].join(' ')

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-text-muted mr-0.5">Category</span>

      <button
        type="button"
        aria-pressed={selected === ''}
        onClick={() => onSelect('')}
        className={chip(selected === '')}
      >
        All
        <span className="tabular-nums opacity-70">{total}</span>
      </button>

      {facets.map((f) => (
        <button
          key={f.key}
          type="button"
          aria-pressed={selected === f.key}
          onClick={() => onSelect(selected === f.key ? '' : f.key)}
          className={chip(selected === f.key)}
          title={f.variants.length > 1 ? `Includes: ${f.variants.join(', ')}` : undefined}
        >
          {f.label}
          <span className="tabular-nums opacity-70">{f.count}</span>
          {f.variants.length > 1 && <Icon name="info" size={11} className="opacity-70" />}
        </button>
      ))}
    </div>
  )
}
