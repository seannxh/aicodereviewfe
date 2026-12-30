import { useState } from 'react'
import { SEVERITIES, severityStyle } from '../lib/severity'
import { niceMax, type Day } from '../lib/stats'
import { step } from '../lib/step'
import { cn } from '../lib/cn'

/** Findings per day, stacked by severity. */
export function FindingsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null)
  const total = (d: Day) => d.error + d.warning + d.suggestion
  const top = niceMax(Math.max(...days.map(total)))
  const every = Math.ceil(days.length / 7)
  const shown = active === null ? null : days[active]

  return (
    <div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-muted">
        {SEVERITIES.map((s) => (
          <li key={s} className="flex items-center gap-1.5"><span className={cn('h-3 w-3 rounded', severityStyle[s].mark)} aria-hidden /> {severityStyle[s].label}s</li>
        ))}
      </ul>
      <div className="relative mt-4 h-56 pl-8" aria-hidden onMouseLeave={() => setActive(null)}>
        {[1, 0.5, 0].map((at) => (
          <div key={at} className="absolute inset-x-0 flex translate-y-1/2 items-center" style={{ bottom: `${at * 100}%` }}>
            <span className="w-6 text-right text-xs font-bold tabular-nums text-muted">{top * at}</span>
            <span className="ml-2 h-px flex-1 bg-line" />
          </div>
        ))}
        <div className="relative flex h-full items-end">
          {days.map((d, i) => (
            <div key={d.date} onMouseEnter={() => setActive(i)} className={cn('flex h-full flex-1 items-end justify-center rounded-t-lg px-px transition-colors', active === i && 'bg-sun/25')}>
              <div className="grow-y flex w-full max-w-6 flex-col-reverse gap-0.5" style={{ ...step(i), height: `${(total(d) / top) * 100}%` }}>
                {SEVERITIES.filter((s) => d[s] > 0).map((s) => (
                  <span key={s} className={cn('block min-h-0 last:rounded-t', severityStyle[s].mark)} style={{ flex: d[s] }} />
                ))}
              </div>
            </div>
          ))}
        </div>
        {shown && active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-40 -translate-x-1/2 rounded-2xl bg-bar px-3.5 py-3 text-sm font-bold text-on-bar shadow-xl"
            style={{ left: `clamp(5.5rem, calc(2rem + (100% - 2rem) * ${(active + 0.5) / days.length}), calc(100% - 5rem))` }}
          >
            <p>{shown.label}</p>
            <p className="mb-1 text-xs opacity-80">{shown.reviews} {shown.reviews === 1 ? 'review' : 'reviews'}</p>
            {SEVERITIES.map((s) => (
              <p key={s} className="flex items-center gap-1.5">
                <span className={cn('h-2.5 w-2.5 rounded-sm ring-1 ring-on-bar/40', severityStyle[s].mark)} /> {severityStyle[s].label}s <span className="ml-auto tabular-nums">{shown[s]}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <div className="mt-2 flex pl-8 text-xs font-bold text-muted" aria-hidden>
        {days.map((d, i) => <span key={d.date} className="flex-1 whitespace-nowrap text-center">{(days.length - 1 - i) % every === 0 ? d.label : ''}</span>)}
      </div>
      <table className="sr-only">
        <caption>Findings per day</caption>
        <thead><tr><th>Day</th><th>Reviews</th>{SEVERITIES.map((s) => <th key={s}>{severityStyle[s].label}s</th>)}</tr></thead>
        <tbody>{days.map((d) => <tr key={d.date}><th>{d.label}</th><td>{d.reviews}</td>{SEVERITIES.map((s) => <td key={s}>{d[s]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

/** A small trend line for a number card. The number itself is next to it, so this is decoration. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const top = Math.max(1, ...values)
  const points = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * 100, 28 - (v / top) * 24] as const)
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden className={cn('grow-y h-10 w-full text-brand', className)}>
      <path d={`${line}L100 30L0 30Z`} fill="rgb(var(--sun))" fillOpacity=".3" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** How much of a whole is done. */
export function Ring({ value, total, label }: { value: number; total: number; label: string }) {
  const share = total === 0 ? 1 : value / total
  return (
    <div role="img" aria-label={`${value} of ${total} ${label}`} className="relative grid h-28 w-28 shrink-0 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--sun))" strokeOpacity=".3" strokeWidth="12" />
        {share > 0 && (
          <circle
            cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--ok))" strokeWidth="12" strokeLinecap="round"
            pathLength={100} strokeDasharray={`${share * 100} 100`} className="transition-[stroke-dasharray] duration-700"
          />
        )}
      </svg>
      <span className="font-display text-2xl font-extrabold leading-none">{value}/{total}</span>
    </div>
  )
}

/** One bar per row, longest first. */
export function BarList({ rows }: { rows: { name: string; value: number }[] }) {
  const top = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
            <span className="truncate">{r.name}</span><span className="tabular-nums">{r.value}</span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-sun/25">
            <div className="grow-x h-full rounded-full bg-brand" style={{ ...step(i), width: `${(r.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
