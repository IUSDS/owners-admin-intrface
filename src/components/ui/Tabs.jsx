import { useState } from 'react'

export default function Tabs({ tabs, defaultValue, onChange }) {
  const [active, setActive] = useState(defaultValue ?? tabs[0]?.value)

  function handle(value) {
    setActive(value)
    onChange?.(value)
  }

  const current = tabs.find(t => t.value === active)

  return (
    <div>
      <div className="inline-flex bg-card-tint-hi rounded-2xl p-1">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => handle(t.value)}
            className={[
              'px-4 h-9 rounded-xl text-sm font-medium transition-colors',
              active === t.value
                ? 'bg-white text-navy shadow-card'
                : 'text-link hover:text-navy',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-5">{current?.content}</div>
    </div>
  )
}
