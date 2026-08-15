/**
 * Numeric input with a unit affix.
 *
 * The finance module is almost entirely money and percentages, and a bare
 * number with no visible unit is exactly how a 20% share becomes $20. The base
 * Input has no affix support, so this wraps it.
 *
 * Value is held as a *string* so partial input ("1.", "") stays typeable;
 * callers parse with parseDecimal() and validate with validateNumber(), both
 * from lib/money.js.
 */

export default function NumberField({
  label,
  hint,
  unit, // 'currency' | 'percent' | string suffix | undefined
  value,
  onChange,
  min,
  max,
  step = 'any',
  disabled = false,
  invalid = false,
  id,
  className = '',
  ...props
}) {
  const isCurrency = unit === 'currency'
  const isPercent = unit === 'percent'
  const suffix = isPercent ? '%' : !isCurrency && unit ? unit : null

  const describedBy = hint ? `${id || 'nf'}-hint` : undefined

  return (
    <label className={`block ${className}`}>
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}
      <div className="relative">
        {isCurrency && (
          <span
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted pointer-events-none"
          >
            $
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange?.(e.target.value)}
          className={[
            'w-full h-10 rounded-xl bg-white border text-sm text-text-slate tabular-nums',
            'placeholder:text-text-placeholder',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50 focus:border-border-blue',
            invalid ? 'border-status-offline' : 'border-divider-blue',
            disabled ? 'opacity-50 cursor-not-allowed' : '',
            isCurrency ? 'pl-7' : 'pl-3',
            suffix ? 'pr-9' : 'pr-3',
          ].join(' ')}
          {...props}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text-muted pointer-events-none"
          >
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <span
          id={describedBy}
          className={`block text-xs mt-1 ${invalid ? 'text-status-offline' : 'text-text-muted'}`}
        >
          {hint}
        </span>
      )}
    </label>
  )
}
