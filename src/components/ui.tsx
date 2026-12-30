import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type MouseEventHandler, type ReactNode } from 'react'
import { AlertTriangle, Check, CheckCircle2, Clock, Copy, Lightbulb, Loader2, Moon, OctagonAlert, SkipForward, Sun, X, XCircle } from 'lucide-react'
import Buddy, { type Mood } from './Buddy'
import { cn } from '../lib/cn'
import { SEVERITIES, severityStyle } from '../lib/severity'
import { useCopy } from '../lib/useCopy'
import { useTheme } from '../lib/useTheme'
import type { Review, ReviewStatus, Severity } from '../types'

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand/90',
  sun: 'bg-sun text-[#2a0d13] hover:brightness-105',
  secondary: 'border-2 border-line bg-surface text-fg hover:border-edge hover:bg-subtle',
  quiet: 'text-muted hover:bg-subtle hover:text-fg',
}
const base = 'inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 text-[15px] font-extrabold transition duration-150 active:scale-95'

export type Variant = keyof typeof variants

/** Button styles for links that act like buttons. */
export function ButtonLink({ href, variant = 'primary', className, children, newTab, onClick }: {
  href: string; variant?: Variant; className?: string; children: ReactNode; newTab?: boolean; onClick?: MouseEventHandler
}) {
  return (
    <a href={href} onClick={onClick} className={cn(base, variants[variant], className)} {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; small?: boolean }

export function Button({ variant = 'primary', loading, small, disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(base, 'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100', small && 'h-9 rounded-xl px-3.5 text-sm', variants[variant], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function CopyButton({ text, label, small, variant = 'secondary' }: { text: string; label: string; small?: boolean; variant?: Variant }) {
  const { copied, copy } = useCopy()
  const Icon = copied ? Check : Copy
  return (
    <Button variant={variant} small={small} onClick={() => copy(text)}>
      <Icon className="h-4 w-4" aria-hidden /> <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </Button>
  )
}

/** Shows a check or a cross in the knob, so the state doesn't rest on colour alone. */
export function Switch({ on, label, busy, disabled, title, onChange }: {
  on: boolean; label: string; busy?: boolean; disabled?: boolean; title?: string; onChange: (on: boolean) => void
}) {
  const Icon = busy ? Loader2 : on ? Check : X
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-busy={busy}
      title={title}
      disabled={disabled || busy}
      onClick={() => onChange(!on)}
      className={cn('relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-300 disabled:cursor-not-allowed', disabled && 'opacity-60', on ? 'bg-ok' : 'bg-muted')}
    >
      <span className={cn('grid h-6 w-6 place-items-center rounded-full bg-white text-[#2a0d13] shadow transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.6)]', on ? 'translate-x-7' : 'translate-x-1')}>
        <Icon className={cn('h-3.5 w-3.5', busy && 'animate-spin')} strokeWidth={3.5} aria-hidden />
      </span>
    </button>
  )
}

export function Card({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  return <div style={style} className={cn('card', className)}>{children}</div>
}

export function CardHeader({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
      <div>
        <h2 className="text-xl font-bold leading-tight">{title}</h2>
        {hint && <p className="text-sm font-semibold text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rise flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl font-extrabold leading-none tracking-tight">{title}</h1>
        {children && <p className="mt-2 max-w-2xl font-semibold text-muted">{children}</p>}
      </div>
      {action}
    </div>
  )
}

export function Logo({ mood, className }: { mood?: Mood; className?: string }) {
  return (
    <span className={cn('buddy-host inline-flex items-center gap-2', className)}>
      <Buddy mood={mood} className="h-10 w-10" />
      <span className="font-display text-2xl font-extrabold leading-none tracking-tight">ReviewAI</span>
    </span>
  )
}

export function ThemeButton({ className }: { className?: string }) {
  const { dark, toggle } = useTheme()
  const Icon = dark ? Sun : Moon
  return (
    <button type="button" onClick={toggle} aria-label={dark ? 'Use light theme' : 'Use dark theme'} className={cn('grid h-11 w-11 place-items-center rounded-2xl transition active:scale-90', className)}>
      <Icon className="h-5 w-5" aria-hidden />
    </button>
  )
}

/** One choice out of a few. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-sun/25 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn('h-9 whitespace-nowrap rounded-xl px-3.5 text-sm font-extrabold transition active:scale-95',
            o.value === value ? 'bg-brand text-on-brand' : 'text-muted hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const STATUS: Record<ReviewStatus, { label: string; className: string; icon: typeof Clock }> = {
  pending: { label: 'Queued', className: 'bg-muted/15 text-muted', icon: Clock },
  processing: { label: 'Reviewing', className: 'bg-info/10 text-info', icon: Loader2 },
  complete: { label: 'Reviewed', className: 'bg-ok/10 text-ok', icon: CheckCircle2 },
  failed: { label: 'Failed', className: 'bg-danger/10 text-danger', icon: XCircle },
}

const SKIPPED = { label: 'Skipped', className: 'bg-muted/15 text-muted', icon: SkipForward }

export function StatusPill({ status, skipped }: Pick<Review, 'status' | 'skipped'>) {
  const { label, className, icon: Icon } = skipped ? SKIPPED : STATUS[status]
  return (
    <span className={cn('inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-extrabold', className)}>
      <Icon className={cn('h-4 w-4', status === 'processing' && 'animate-spin')} aria-hidden /> {label}
    </span>
  )
}

const SEVERITY_ICON: Record<Severity, typeof Clock> = { error: OctagonAlert, warning: AlertTriangle, suggestion: Lightbulb }

export function SeverityPill({ severity, count, short }: { severity: Severity; count?: number; short?: boolean }) {
  const { label, pill } = severityStyle[severity]
  const Icon = SEVERITY_ICON[severity]
  return (
    <span className={cn('inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-extrabold tabular-nums', pill)}>
      <Icon className="h-4 w-4" aria-hidden />
      {count === undefined ? label : <span>{count}<span className={cn(short && 'sr-only')}> {label.toLowerCase()}{count === 1 ? '' : 's'}</span></span>}
    </span>
  )
}

export function Tally({ counts, short }: { counts: Review['counts']; short?: boolean }) {
  const present = SEVERITIES.filter((s) => counts[s] > 0)
  if (present.length === 0) return <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-ok/10 px-2.5 text-[13px] font-extrabold text-ok"><Check className="h-4 w-4" aria-hidden /> All clear</span>
  return <span className="flex flex-wrap gap-1.5">{present.map((s) => <SeverityPill key={s} severity={s} count={counts[s]} short={short} />)}</span>
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-xl', className)} aria-hidden />
}

/** Placeholder rows in the shape of the list they stand in for. */
export function SkeletonRows({ rows = 5, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-5 p-5 sm:p-6">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-11 w-11 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className={cn('h-4', ['w-3/5', 'w-2/5', 'w-1/2'][i % 3])} />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function Notice({ tone = 'danger', action, children }: { tone?: 'danger' | 'warn'; action?: ReactNode; children: ReactNode }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('pop flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-3xl border-2 bg-surface px-5 py-4 font-semibold',
        tone === 'danger' ? 'border-danger text-danger' : 'border-warn text-warn')}
    >
      <div className="min-w-0 flex-1 basis-60">{children}</div>
      {action}
    </div>
  )
}

export function EmptyState({ title, children, action, mood = 'awake' }: { title: string; children: ReactNode; action?: ReactNode; mood?: Mood }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Buddy mood={mood} className="h-24 w-24" />
      <h2 className="mt-5 text-2xl font-bold">{title}</h2>
      <p className="mt-1 max-w-md font-semibold text-muted">{children}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])'

export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  const titleId = useId()

  useEffect(() => { close.current = onClose }, [onClose])

  // keep the keyboard inside while open, and put focus back afterwards
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.querySelector<HTMLElement>('input')?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close.current()
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const edge = e.shiftKey ? items[0] : items[items.length - 1]
      if (document.activeElement === edge) {
        e.preventDefault()
        items[e.shiftKey ? items.length - 1 : 0].focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 pt-[12vh]">
      <div className="fixed inset-0 bg-[#2a0d13]/60 backdrop-blur-sm" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cn('card pop relative w-full p-6', wide ? 'max-w-xl' : 'max-w-md')}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-2xl font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid h-10 w-10 place-items-center rounded-2xl text-muted hover:bg-subtle hover:text-fg">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
