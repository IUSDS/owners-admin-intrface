/**
 * Copy-to-clipboard button.
 *
 * Snapshot hashes, booking ids and the raw payload all need copying, and an
 * audit trail is exactly where "I'll just retype this 64-char hash" goes wrong.
 *
 * Success is announced in a live region rather than signalled only by the icon
 * swap, so it lands for screen-reader users too.
 */
import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

export default function CopyButton({
  value,
  label = 'Copy',
  /** What the announcement calls it, e.g. "Snapshot hash copied". */
  what = 'Value',
  size = 14,
  className = '',
}) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value ?? ''))
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard is unavailable over plain HTTP and in some locked-down
      // browsers. Failing silently would look like a broken button, so leave
      // the un-copied state and let the visible value be selected manually.
      setCopied(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className={[
          'inline-flex items-center gap-1 h-7 px-2 rounded-lg text-xs font-medium transition-colors',
          'text-text-muted hover:text-navy hover:bg-chip',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
          className,
        ].join(' ')}
      >
        <Icon name={copied ? 'check' : 'copy'} size={size} className={copied ? 'text-status-available' : ''} />
        {label && <span>{copied ? 'Copied' : label}</span>}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? `${what} copied to clipboard` : ''}
      </span>
    </>
  )
}
