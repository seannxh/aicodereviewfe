import { Wrench } from 'lucide-react'
import { SeverityPill } from './ui'
import type { Severity } from '../types'

/** What is wrong and how to fix it. */
export function FindingText({ comment, suggestion }: { comment: string; suggestion: string | null }) {
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-wrap break-words text-base font-semibold leading-relaxed">{comment}</p>
      {suggestion && (
        <p className="flex gap-2.5 whitespace-pre-wrap text-[15px] break-words rounded-2xl bg-ok/10 px-4 py-3 font-semibold leading-relaxed">
          <Wrench className="mt-1 h-4 w-4 shrink-0 text-ok" aria-hidden />
          <span className="min-w-0"><span className="font-extrabold text-ok">Fix: </span>{suggestion}</span>
        </p>
      )}
    </div>
  )
}

/** A comment bubble, as it sits under a line of code. */
export default function Finding({ severity, comment, suggestion }: { severity: Severity; comment: string; suggestion: string | null }) {
  return (
    <div className="pop space-y-3 rounded-2xl rounded-tl-md bg-surface p-4 text-fg shadow-lg">
      <SeverityPill severity={severity} />
      <FindingText comment={comment} suggestion={suggestion} />
    </div>
  )
}
