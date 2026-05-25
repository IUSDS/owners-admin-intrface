import Icon from './Icon.jsx'

export default function Drawer({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-navy/30 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md h-full bg-white shadow-elev flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-divider-blue">
          <h2 className="font-semibold text-navy">{title}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-navy">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-divider-blue">{footer}</div>}
      </div>
    </div>
  )
}
