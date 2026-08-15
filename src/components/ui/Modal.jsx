import { useId } from 'react'
import Icon from './Icon.jsx'
import useDialog from '../../hooks/useDialog.js'

/**
 * `dismissible={false}` — for dialogs holding unsaved work.
 *
 * A backdrop click or Escape discards whatever the dialog holds. That is right
 * for a confirmation and wrong for a multi-step wizard, where one stray click
 * outside the panel throws away a booking selection that took real effort to
 * assemble. When false, both gestures route to `onRequestClose` (typically an
 * "are you sure?" step) instead of closing outright.
 *
 * `describedById` names the element that explains the dialog's consequence, so
 * a screen reader announces the stakes along with the title rather than the
 * close button.
 */
export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  dismissible = true,
  onRequestClose,
  describedById,
}) {
  const titleId = useId()
  const requestClose = dismissible ? onClose : onRequestClose || (() => {})
  const panelRef = useDialog(open, requestClose)

  if (!open) return null
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={requestClose}>
      <div className="absolute inset-0 bg-navy/30 backdrop-blur-sm" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedById}
        tabIndex={-1}
        className={`relative w-full ${widths[size]} bg-white rounded-3xl shadow-elev outline-none`}
        onClick={e => e.stopPropagation()}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-divider-blue">
          <h2 id={titleId} className="font-semibold text-navy">{title}</h2>
          <button
            onClick={requestClose}
            aria-label="Close dialog"
            className="text-text-muted hover:text-navy rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-divider-blue flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}
