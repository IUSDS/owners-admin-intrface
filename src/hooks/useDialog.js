/**
 * Dialog accessibility: Esc to close, focus trap, focus restore.
 *
 * Shared by Modal and Drawer. Without this a keyboard user tabs straight out of
 * an open dialog into the page behind it and cannot get back — which matters a
 * lot when the dialog is confirming a change to every payout in the business.
 *
 * Returns a ref to attach to the dialog panel.
 */
import { useEffect, useRef } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export default function useDialog(open, onClose) {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)

  // Kept in a ref so the key handler always sees the latest onClose without
  // re-registering the listener on every render (onClose is usually inline).
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const previouslyFocused = document.activeElement

    // Move focus into the dialog (first field, else the panel itself).
    const first = panel?.querySelector(FOCUSABLE)
    if (first) first.focus()
    else panel?.focus()

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current?.()
        return
      }
      if (e.key !== 'Tab' || !panel) return

      const items = Array.from(panel.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
      if (items.length === 0) {
        e.preventDefault()
        return
      }
      const firstEl = items[0]
      const lastEl = items[items.length - 1]

      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    // Stop the page behind the dialog from scrolling under it.
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = prevOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [open])

  return panelRef
}
