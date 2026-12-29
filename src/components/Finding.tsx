import { SeverityLabel } from './ui'
import type { Severity } from '../types'

/** What is wrong and how to fix it. The same everywhere a finding is shown. */
export default function Finding({ severity, comment, suggestion }: { severity: Severity; comment: string; suggestion: string | null }) {
  return (
    <div className="max-w-2xl space-y-2 text-sm leading-relaxed">
      <SeverityLabel severity={severity} />
      <p className="whitespace-pre-wrap break-words">{comment}</p>
      {suggestion && (
        <p className="whitespace-pre-wrap break-words border-l-2 border-ok pl-3">
          <span className="font-semibold text-ok">Fix: </span>{suggestion}
        </p>
      )}
    </div>
  )
}
