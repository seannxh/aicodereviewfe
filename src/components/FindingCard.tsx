import { Check, ExternalLink, RotateCcw, X } from 'lucide-react'
import CodeSheet from './CodeSheet'
import { FindingText } from './Finding'
import { Button, CopyButton, SeverityPill } from './ui'
import { cn } from '../lib/cn'
import { lineUrl } from '../lib/reviewText'
import { severityStyle } from '../lib/severity'
import { step } from '../lib/step'
import type { Resolution, Review, ReviewComment, Snippet } from '../types'

export default function FindingCard({ review, comment, snippet, index, busy, onResolve }: {
  review: Review; comment: ReviewComment; snippet?: Snippet; index: number; busy: boolean
  onResolve: (resolution: Resolution | 'open') => void
}) {
  const url = lineUrl(review, comment)
  const where = `${comment.filePath || 'Whole change'}${comment.lineNumber == null ? '' : `:${comment.lineNumber}`}`
  const done = comment.resolution

  return (
    <li className={cn('card rise overflow-hidden border-l-8', done ? 'border-l-ok' : severityStyle[comment.severity].edge)} style={step(Math.min(index, 8))}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-4">
        <SeverityPill severity={comment.severity} />
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" title="Open this line on GitHub" className="inline-flex min-w-0 items-center gap-1.5 break-all font-mono text-[13px] font-semibold text-brand hover:underline">
            {where} <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </a>
        ) : <span className="min-w-0 break-all font-mono text-[13px] font-semibold">{where}</span>}
        {done && (
          <span className="pop ml-auto inline-flex h-7 items-center gap-1.5 rounded-full bg-ok/10 px-2.5 text-[13px] font-extrabold text-ok">
            <Check className="h-4 w-4" aria-hidden /> {done === 'fixed' ? 'Fixed' : 'Dismissed'}
          </span>
        )}
      </div>
      {snippet && !done && (
        <CodeSheet lines={snippet.lines.map((text, i) => ({ number: snippet.firstLine + i, text, marked: snippet.firstLine + i === comment.lineNumber }))} />
      )}
      <div className={cn('space-y-4 px-5 pb-5', snippet && !done ? 'pt-5' : 'pt-0')}>
        {done ? <p className="font-semibold text-muted">{comment.comment}</p> : <FindingText comment={comment.comment} suggestion={comment.suggestion} />}
        <div className="flex flex-wrap gap-2">
          {done ? (
            <Button variant="secondary" small loading={busy} onClick={() => onResolve('open')}><RotateCcw className="h-4 w-4" aria-hidden /> Reopen</Button>
          ) : (
            <>
              <Button variant="sun" small loading={busy} onClick={() => onResolve('fixed')}><Check className="h-4 w-4" strokeWidth={3} aria-hidden /> Mark fixed</Button>
              <Button variant="secondary" small disabled={busy} onClick={() => onResolve('dismissed')}><X className="h-4 w-4" aria-hidden /> Dismiss</Button>
              <CopyButton small variant="quiet" label="Copy" text={`${where} ${comment.comment}${comment.suggestion ? `\nFix: ${comment.suggestion}` : ''}`} />
            </>
          )}
        </div>
      </div>
    </li>
  )
}
