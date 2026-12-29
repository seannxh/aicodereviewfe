import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Check, Copy, Loader2, Moon, Sun, X } from 'lucide-react'
import { cn } from '../lib/cn'
import { SEVERITIES, severityStyle } from '../lib/severity'
import { useCopy } from '../lib/useCopy'
import { useTheme } from '../lib/useTheme'
import type { Review, ReviewStatus, Severity } from '../types'

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand/90',
  secondary: 'border border-edge bg-surface text-fg hover:bg-subtle',
}
const base = 'inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded px-3.5 text-sm font-medium transition-colors'

/** Button styles for links that act like buttons. */
export function ButtonLink({ href, variant = 'primary', className, children, newTab }: {
  href: string; variant?: keyof typeof variants; className?: string; children: ReactNode; newTab?: boolean
}) {
  return (
    <a href={href} className={cn(base, variants[variant], className)} {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; loading?: boolean }

export function Button({ variant = 'primary', loading, disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(base, 'disabled:cursor-not-allowed disabled:opacity-55', variants[variant], className)}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const { copied, copy } = useCopy()
  const Icon = copied ? Check : Copy
  return (
    <Button variant="secondary" onClick={() => copy(text)} className={className}>
      <Icon className="h-4 w-4" aria-hidden /> <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </Button>
  )
}

/** On is filled, off is hollow, so the state doesn't rest on colour alone. */
export function Switch({ on, label, busy, disabled, title, onBar, onChange }: {
  on: boolean; label: string; busy?: boolean; disabled?: boolean; title?: string; onBar?: boolean; onChange: (on: boolean) => void
}) {
  const color = onBar ? 'border-on-bar' : 'border-brand'
  const track = on ? (onBar ? 'bg-on-bar' : 'bg-brand') : 'bg-transparent'
  const knob = on ? (onBar ? 'translate-x-5 bg-bar' : 'translate-x-5 bg-on-brand') : (onBar ? 'translate-x-0.5 bg-on-bar' : 'translate-x-0.5 bg-brand')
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
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors disabled:cursor-not-allowed disabled:opacity-60', color, track)}
    >
      <span className={cn('h-4 w-4 rounded-full transition-transform', knob)} />
    </button>
  )
}

/** A cream sheet lying on the yellow page. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('overflow-hidden rounded-md border border-edge bg-surface', className)}>{children}</div>
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 24 26" className="h-7 w-auto" aria-hidden>
        <rect x=".5" y=".5" width="23" height="25" rx="2" fill="#f8d66d" stroke="#5a0e20" />
        <path d="M5.5 1v24M7.7 1v24" stroke="#74122a" strokeWidth=".9" />
        <path d="M11 7.5h8.5M11 18.5h8.5" stroke="#74122a" strokeOpacity=".45" strokeWidth="1.5" />
        <path d="M11 13h8.5" stroke="#74122a" strokeWidth="3" />
      </svg>
      <span className="text-base font-semibold tracking-tight">ReviewAI</span>
    </span>
  )
}

export function ThemeButton({ className }: { className?: string }) {
  const { dark, toggle } = useTheme()
  const Icon = dark ? Sun : Moon
  return (
    <button type="button" onClick={toggle} aria-label={dark ? 'Use light theme' : 'Use dark theme'} className={cn('grid h-9 w-9 place-items-center rounded', className)}>
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  )
}

const STATUS: Record<ReviewStatus, { label: string; className: string }> = {
  pending: { label: 'Queued', className: 'text-muted' },
  processing: { label: 'Reviewing', className: 'text-info' },
  complete: { label: 'Reviewed', className: 'text-ok' },
  failed: { label: 'Failed', className: 'text-danger' },
}

export function StatusText({ status }: { status: ReviewStatus }) {
  const { label, className } = STATUS[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm font-medium', className)}>
      {status === 'processing' && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
      {label}
    </span>
  )
}

export function SeverityLabel({ severity }: { severity: Severity }) {
  const { label, text, mark } = severityStyle[severity]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm font-semibold', text)}>
      <span className={cn('h-3 w-1', mark)} aria-hidden /> {label}
    </span>
  )
}

/** "2 errors, 1 warning" in the severity colours. */
export function Tally({ counts }: { counts: Review['counts'] }) {
  const present = SEVERITIES.filter((s) => counts[s] > 0)
  if (present.length === 0) return <span className="text-sm text-muted">No findings</span>
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
      {present.map((s) => (
        <span key={s} className={cn('inline-flex items-center gap-1.5 font-medium tabular-nums', severityStyle[s].text)}>
          <span className={cn('h-3 w-1', severityStyle[s].mark)} aria-hidden />
          {counts[s]} {severityStyle[s].label.toLowerCase()}{counts[s] === 1 ? '' : 's'}
        </span>
      ))}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-sm bg-brand/15', className)} aria-hidden />
}

/** Placeholder rows in the shape of the list they stand in for. */
export function SkeletonRows({ rows = 5, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="pad-row border-b border-line last:border-0">
          <div className="pad-margin flex justify-end py-5"><Skeleton className="h-3 w-7" /></div>
          <div className="space-y-2.5 px-4 py-4">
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
      className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border border-l-4 bg-surface px-4 py-3 text-sm',
        tone === 'danger' ? 'border-danger text-danger' : 'border-warn text-warn')}
    >
      <div className="min-w-0 flex-1 basis-60">{children}</div>
      {action}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="pad-row">
      <div className="pad-margin" />
      <div className="px-4 py-12 sm:px-8">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-muted">{children}</p>
        {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  )
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])'

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
      <div className="fixed inset-0 bg-[#2e0a12]/60" onClick={onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative w-full max-w-md rounded-md border border-edge bg-surface p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid h-9 w-9 place-items-center rounded text-muted hover:bg-subtle hover:text-fg">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
