import Icon from './Icon.jsx'

export default function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  if (!open) return null
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-navy/30 backdrop-blur-sm" />
      <div
        className={`relative w-full ${widths[size]} bg-white rounded-3xl shadow-elev`}
        onClick={e => e.stopPropagation()}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-divider-blue">
          <h2 className="font-semibold text-navy">{title}</h2>
          <button onClick={onClose} className="text-text-muted hover:text-navy">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-divider-blue flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}
