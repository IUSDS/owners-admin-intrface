/**
 * Toast notifications.
 *
 * Finance writes happen inside modals that close on success, so an inline
 * success banner would unmount before it could be read. Toasts survive the
 * dialog and announce themselves to assistive tech via an aria-live region.
 *
 * Mounted once in AdminLayout; consumed with useToast().
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Icon from './Icon.jsx'

const ToastContext = createContext(null)

const VARIANTS = {
  success: { icon: 'check', cls: 'border-status-available/40 bg-white', accent: 'text-status-available' },
  error: { icon: 'warning', cls: 'border-status-offline/40 bg-white', accent: 'text-status-offline' },
  warn: { icon: 'warning', cls: 'border-status-trip/40 bg-white', accent: 'text-status-trip' },
  info: { icon: 'info', cls: 'border-divider-blue bg-white', accent: 'text-navy' },
}

let seq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (toast) => {
      const id = ++seq
      const duration = toast.duration ?? (toast.variant === 'error' ? 8000 : 5000)
      setToasts((list) => [...list, { id, variant: 'info', ...toast }])
      if (duration > 0) setTimeout(() => dismiss(id), duration)
      return id
    },
    [dismiss]
  )

  const value = useMemo(
    () => ({
      push,
      dismiss,
      success: (title, description) => push({ variant: 'success', title, description }),
      error: (title, description) => push({ variant: 'error', title, description }),
      warn: (title, description) => push({ variant: 'warn', title, description }),
      info: (title, description) => push({ variant: 'info', title, description }),
    }),
    [push, dismiss]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none"
        role="region"
        aria-label="Notifications"
      >
        {toasts.map((t) => {
          const v = VARIANTS[t.variant] || VARIANTS.info
          return (
            <div
              key={t.id}
              role="status"
              aria-live="polite"
              className={[
                'pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-elev',
                v.cls,
              ].join(' ')}
            >
              <Icon name={v.icon} size={18} className={`${v.accent} shrink-0 mt-0.5`} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-navy">{t.title}</div>
                {t.description && (
                  <div className="text-xs text-text-slate mt-0.5 break-words">{t.description}</div>
                )}
                {t.action && <div className="mt-2">{t.action}</div>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="text-text-muted hover:text-navy shrink-0"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within a ToastProvider')
  return ctx
}
