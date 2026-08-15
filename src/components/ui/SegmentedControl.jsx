/**
 * Segmented single-choice control (Current · Previous · Diff).
 *
 * Visually matches TabNav, but the choice is local state rather than a route —
 * a snapshot comparison mode isn't a place you navigate to.
 *
 * Implemented as a radiogroup: arrow keys move *and* select, which is the
 * expected pattern for a small mutually-exclusive set, and roving tabindex
 * keeps it to a single tab stop.
 */
import { useRef } from 'react'
import Icon from './Icon.jsx'

export default function SegmentedControl({
  options = [], // [{ value, label, icon?, disabled? }]
  value,
  onChange,
  ariaLabel = 'View',
  className = '',
}) {
  const ref = useRef(null)

  const enabled = options.filter((o) => !o.disabled)

  function onKeyDown(e) {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(e.key)) return
    e.preventDefault()

    const i = enabled.findIndex((o) => o.value === value)
    let next
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = enabled.length - 1
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % enabled.length
    else next = (i - 1 + enabled.length) % enabled.length

    const opt = enabled[next]
    if (!opt) return
    onChange?.(opt.value)
    // Move focus with the selection so the roving tabindex stays truthful.
    ref.current?.querySelector(`[data-value="${CSS.escape(opt.value)}"]`)?.focus()
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={['inline-flex bg-card-tint-hi rounded-2xl p-1', className].join(' ')}
    >
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            data-value={o.value}
            aria-checked={selected}
            disabled={o.disabled}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange?.(o.value)}
            className={[
              'px-3.5 h-9 inline-flex items-center gap-1.5 rounded-xl text-sm font-medium transition-colors',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
              o.disabled ? 'opacity-40 cursor-not-allowed' : '',
              selected ? 'bg-white text-navy shadow-card' : 'text-link hover:text-navy',
            ].join(' ')}
          >
            {o.icon && <Icon name={o.icon} size={14} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
