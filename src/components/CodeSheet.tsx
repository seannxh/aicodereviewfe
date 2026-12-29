import type { ReactNode } from 'react'
import { Sheet } from './ui'
import { cn } from '../lib/cn'

export interface CodeLine {
  number: number
  /** A leading "+" marks an added line. */
  text: string
  note?: ReactNode
}

/** A changed file on the pad: line numbers in the margin, notes under the line they are about. */
export default function CodeSheet({ file, lines, className }: { file: string; lines: CodeLine[]; className?: string }) {
  return (
    <Sheet className={className}>
      <p className="truncate border-b border-line bg-subtle px-4 py-2.5 font-mono text-xs">{file}</p>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={`Code in ${file}`}>
        <div className="min-w-max sm:min-w-0">
          {lines.map(({ number, text, note }) => (
            <div key={number} className="pad-row">
              <span className="pad-margin select-none leading-7">{number}</span>
              <div className="min-w-0">
                <code className={cn('block whitespace-pre px-4 font-mono text-[13px] leading-7', text.startsWith('+') && 'bg-ok/10')}>{text}</code>
                {note && <div className="w-[calc(100vw-7rem)] max-w-xl space-y-3 px-4 py-3 sm:w-auto">{note}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
