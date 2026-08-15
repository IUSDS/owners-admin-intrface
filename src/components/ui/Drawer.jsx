import { useId } from 'react'
import Icon from './Icon.jsx'
import useDialog from '../../hooks/useDialog.js'

const SIZES = {
  md: 'max-w-md',
  // Wide enough for a money breakdown with its own explanatory column.
  lg: 'max-w-2xl',
}

export default function Drawer({ open, onClose, title, children, footer, size = 'md' }) {
  const titleId = useId()
  const panelRef = useDialog(open, onClose)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-navy/30 backdrop-blur-sm" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full ${SIZES[size] || SIZES.md} h-full bg-white shadow-elev flex flex-col outline-none`}
        onClick={e => e.stopPropagation()}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-divider-blue">
          <h2 id={titleId} className="font-semibold text-navy">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="text-text-muted hover:text-navy rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-divider-blue">{footer}</div>}
      </div>
    </div>
  )
}
