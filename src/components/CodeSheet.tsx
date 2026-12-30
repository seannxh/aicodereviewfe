import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface CodeLine {
  number: number
  /** A leading "+" marks an added line. */
  text: string
  /** Draws the eye to this line. */
  marked?: boolean
  note?: ReactNode
}

/** Code with line numbers, and notes under the line they are about. */
export default function CodeSheet({ file, lines, className }: { file?: string; lines: CodeLine[]; className?: string }) {
  return (
    <div className={cn('on-bar overflow-hidden bg-code font-mono text-[13px] text-code-fg', className)}>
      {file && (
        <p className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-xs">
          <span className="flex gap-1.5" aria-hidden><i className="h-3 w-3 rounded-full bg-mark-error" /><i className="h-3 w-3 rounded-full bg-sun" /><i className="h-3 w-3 rounded-full bg-mark-suggestion" /></span>
          <span className="truncate">{file}</span>
        </p>
      )}
      <div className="overflow-x-auto py-2" tabIndex={0} role="group" aria-label={file ? `Code in ${file}` : 'Code'}>
        <div className="min-w-max">
          {lines.map(({ number, text, marked, note }) => (
            <div key={number}>
              <div className={cn('flex border-l-4 leading-7', marked ? 'border-sun bg-sun/20' : text.startsWith('+') ? 'border-transparent bg-white/5' : 'border-transparent')}>
                <span className="w-12 shrink-0 select-none pr-4 text-right opacity-60">{number}</span>
                <code className="whitespace-pre pr-4">{text || ' '}</code>
              </div>
              {/* notes stay in view while long lines scroll */}
              {note && <div className="sticky left-0 w-[min(38rem,calc(100vw-4rem))] space-y-3 px-4 py-3 font-sans">{note}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
