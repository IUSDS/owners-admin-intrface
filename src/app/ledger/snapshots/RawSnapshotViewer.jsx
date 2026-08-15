/**
 * The untouched snapshot payload.
 *
 * For a finance audit trail this is a feature, not a debug leftover: when a
 * payout is disputed, the exact bytes the engine returned are the evidence.
 * Collapsed by default, and the <pre> is focusable so it can be scrolled from
 * the keyboard.
 */
import Disclosure from '../../../components/ui/Disclosure.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'

export default function RawSnapshotViewer({ snapshot }) {
  const json = JSON.stringify(snapshot.raw ?? {}, null, 2)

  return (
    <Disclosure
      title="Raw snapshot payload"
      subtitle="Exactly what the API returned, for audit and support."
      icon="copy"
    >
      <div className="flex justify-end mb-2">
        <CopyButton value={json} label="Copy JSON" what="Snapshot payload" />
      </div>
      <pre
        tabIndex={0}
        role="group"
        aria-label="Raw snapshot JSON"
        className="max-h-96 overflow-auto rounded-xl bg-shell/80 border border-divider-blue/60 p-4 text-xs font-mono text-text-slate focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
      >
        {json}
      </pre>
    </Disclosure>
  )
}
