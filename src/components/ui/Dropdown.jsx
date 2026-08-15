import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

/**
 * Custom themed dropdown + async combobox (replaces native <select> where a
 * polished look is needed). Keyboard: arrows to move, Enter to pick, Esc to
 * close. Click-outside closes the popover.
 */

function usePopover(onClose) {
  const ref = useRef(null)
  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [onClose])
  return ref
}

const POPOVER_CLS =
  'absolute z-30 mt-1.5 w-full rounded-xl bg-white border border-divider-blue shadow-elev overflow-hidden'

function OptionRow({ active, selected, onClick, onMouseEnter, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={[
        'w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors',
        active ? 'bg-chip text-navy' : 'text-text-slate',
        selected ? 'font-semibold text-navy' : '',
      ].join(' ')}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {selected && <Icon name="check" size={16} className="shrink-0 text-navy" />}
    </button>
  )
}

/**
 * Dropdown — single-select listbox.
 * options: [{ value, label, hint? }]
 */
export function Dropdown({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  className = '',
  disabled = false,
  /** Id of on-screen text explaining the control — e.g. why it is disabled. */
  describedBy,
}) {
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const ref = usePopover(() => setOpen(false))

  const selected = options.find((o) => o.value === value) || null

  function pick(opt) {
    onChange?.(opt.value, opt)
    setOpen(false)
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') return setOpen(false)
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      setOpen(true)
      setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)))
      return
    }
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(options.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (options[activeIdx]) pick(options[activeIdx])
    }
  }

  return (
    <div className={`relative ${className}`} ref={ref}>
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}
      <button
        type="button"
        disabled={disabled}
        aria-describedby={describedBy}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        className={[
          'w-full h-10 px-3 rounded-xl bg-white border text-sm flex items-center justify-between gap-2 transition-colors',
          open ? 'border-border-blue' : 'border-divider-blue',
          disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-border-blue',
        ].join(' ')}
      >
        <span className={`truncate ${selected ? 'text-text-slate' : 'text-text-placeholder'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <Icon
          name="chevronDown"
          size={16}
          className={`shrink-0 text-text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className={POPOVER_CLS}>
          <div className="max-h-64 overflow-y-auto py-1">
            {options.length === 0 && (
              <div className="px-3 py-2 text-sm text-text-muted">No options</div>
            )}
            {options.map((opt, i) => (
              <OptionRow
                key={opt.value ?? i}
                active={i === activeIdx}
                selected={opt.value === value}
                onClick={() => pick(opt)}
                onMouseEnter={() => setActiveIdx(i)}
              >
                <span className="block truncate">{opt.label}</span>
                {opt.hint && <span className="block text-xs text-text-muted truncate">{opt.hint}</span>}
              </OptionRow>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Combobox — async typeahead picker (used for the owner search).
 * - fetcher(query) => Promise<[{ value, label, hint?, ...extra }]>
 * - value: the currently selected option (or null). Shown as a removable chip.
 */
export function Combobox({
  label,
  value = null,
  onSelect,
  onClear,
  fetcher,
  placeholder = 'Type to search…',
  className = '',
  renderOption,
  minChars = 1,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const ref = usePopover(() => setOpen(false))

  // Debounced async lookup while typing. (State updates happen inside the
  // timeout, so they're async and don't cascade renders.)
  useEffect(() => {
    const q = query.trim()
    let alive = true
    const t = setTimeout(() => {
      if (q.length < minChars) {
        setOptions([])
        return
      }
      setLoading(true)
      fetcher(q)
        .then((opts) => {
          if (!alive) return
          setOptions(opts)
          setActiveIdx(opts.length ? 0 : -1)
        })
        .catch(() => {
          if (alive) setOptions([])
        })
        .finally(() => {
          if (alive) setLoading(false)
        })
    }, 350)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [query, fetcher, minChars])

  function pick(opt) {
    onSelect?.(opt)
    setQuery('')
    setOptions([])
    setOpen(false)
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') return setOpen(false)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(options.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (options[activeIdx]) pick(options[activeIdx])
    } else if (e.key === 'Backspace' && !query && value) {
      onClear?.()
    }
  }

  return (
    <div className={`relative ${className}`} ref={ref}>
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}

      {value ? (
        <div className="w-full h-10 px-2 rounded-xl bg-white border border-divider-blue flex items-center">
          <span className="inline-flex items-center gap-1.5 max-w-full pl-2.5 pr-1 h-7 rounded-full bg-chip text-navy text-sm font-medium">
            <span className="truncate">{value.label}</span>
            <button
              type="button"
              onClick={() => onClear?.()}
              className="h-5 w-5 rounded-full flex items-center justify-center hover:bg-navy/10"
              aria-label="Clear selection"
            >
              <Icon name="close" size={13} />
            </button>
          </span>
        </div>
      ) : (
        <div className="relative">
          <Icon
            name="search"
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
          <input
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            className={[
              'w-full h-10 pl-9 pr-3 rounded-xl bg-white border text-sm text-text-slate placeholder:text-text-placeholder',
              'focus:outline-none focus:border-border-blue border-divider-blue',
            ].join(' ')}
          />
        </div>
      )}

      {open && !value && query.trim().length >= minChars && (
        <div className={POPOVER_CLS}>
          <div className="max-h-72 overflow-y-auto py-1">
            {loading && (
              <div className="px-3 py-2.5 flex items-center gap-2 text-sm text-text-muted">
                <Icon name="refresh" size={14} className="animate-spin" /> Searching…
              </div>
            )}
            {!loading && options.length === 0 && (
              <div className="px-3 py-2.5 text-sm text-text-muted">No matches found.</div>
            )}
            {!loading &&
              options.map((opt, i) => (
                <OptionRow
                  key={opt.value ?? i}
                  active={i === activeIdx}
                  selected={false}
                  onClick={() => pick(opt)}
                  onMouseEnter={() => setActiveIdx(i)}
                >
                  {renderOption ? (
                    renderOption(opt)
                  ) : (
                    <>
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && <span className="block text-xs text-text-muted truncate">{opt.hint}</span>}
                    </>
                  )}
                </OptionRow>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
