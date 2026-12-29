import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { Button, ButtonLink, EmptyState, Notice, Sheet, Skeleton, SkeletonRows, StatusText, Tally } from '../components/ui'
import NewReviewDialog from '../components/NewReviewDialog'
import { useDataSource } from '../lib/dataSource'
import { useReviewer } from '../lib/reviewer'
import { formatDateTime, formatRelative } from '../lib/formatDate'
import { useTitle } from '../lib/useTitle'
import { config } from '../config/env'
import { cn } from '../lib/cn'
import type { Review } from '../types'

const PAGE = 25
const isRunning = (r: Review) => r.status === 'pending' || r.status === 'processing'

const VIEWS: { id: string; label: string; test: (r: Review) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'errors', label: 'With errors', test: (r) => r.counts.error > 0 },
  { id: 'running', label: 'Running', test: isRunning },
  { id: 'failed', label: 'Failed', test: (r) => r.status === 'failed' },
]

function Figure({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="border-b border-r border-line px-4 py-3 sm:border-b-0 sm:py-4">
      <dd className="text-2xl font-semibold tabular-nums leading-tight">{value}</dd>
      <dt className="text-sm text-muted">{label}</dt>
    </div>
  )
}

function Row({ review, to }: { review: Review; to: string }) {
  return (
    <li className="pad-row relative border-b border-line last:border-0 hover:bg-subtle">
      <span className="pad-margin flex items-start justify-end pt-[1.15rem]">#{review.prNumber}</span>
      <div className="grid gap-x-6 gap-y-1.5 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0">
          {/* the link covers the row, so the whole line can be pressed */}
          <Link to={to} className="font-medium after:absolute after:inset-0">{review.prTitle || 'Untitled pull request'}</Link>
          <p className="mt-0.5 truncate text-sm text-muted">
            <span className="font-mono text-[13px]">{review.repoFullName}</span>
            <time dateTime={review.createdAt} title={formatDateTime(review.createdAt)}>, {formatRelative(review.createdAt)}</time>
          </p>
        </div>
        {review.status === 'complete' ? <Tally counts={review.counts} /> : <StatusText status={review.status} />}
      </div>
    </li>
  )
}

export default function Dashboard() {
  const { base, getReviews } = useDataSource()
  const { state: reviewer, refresh } = useReviewer()
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  useTitle('Reviews')

  // filters live in the address, so Back from a review returns to the same list
  const query = params.get('q') ?? ''
  const repo = params.get('repo') ?? ''
  const view = VIEWS.find((v) => v.id === params.get('view')) ?? VIEWS[0]
  const setFilter = (key: string, value: string) => {
    setLimit(PAGE)
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  const load = useCallback(
    () => getReviews()
      .then((data) => { setReviews(data); setError('') })
      .catch((e: Error) => setError(e.message)),
    [getReviews],
  )

  useEffect(() => { load() }, [load])

  // refresh while anything is still running
  const running = reviews?.some(isRunning)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [running, load])

  const all = useMemo(() => reviews ?? [], [reviews])
  const repos = useMemo(() => [...new Set(all.map((r) => r.repoFullName))].sort(), [all])
  const matching = all.filter((r) =>
    (!repo || r.repoFullName === repo)
    && `${r.prTitle} ${r.repoFullName} #${r.prNumber}`.toLowerCase().includes(query.trim().toLowerCase()))
  const visible = matching.filter(view.test)

  const total = (key: 'error' | 'warning') => all.reduce((sum, r) => sum + r.counts[key], 0)
  const off = reviewer?.on === false

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Reviews</h1>
        <Button onClick={() => setCreating(true)} disabled={off} title={off ? 'Turn the reviewer on to start a review' : undefined}>
          <Plus className="h-4 w-4" aria-hidden /> New review
        </Button>
      </div>

      {error && <Notice action={<Button variant="secondary" onClick={load}>Try again</Button>}>{error}</Notice>}

      {reviews === null && !error && <Skeleton className="h-[4.75rem] rounded-md" />}
      {all.length > 0 && (
        <Sheet>
          <dl aria-label="Totals" className={cn('-mb-px -mr-px grid grid-cols-2 sm:mb-0', reviewer ? 'sm:grid-cols-5' : 'sm:grid-cols-4')}>
            <Figure value={all.length} label={all.length === 1 ? 'review' : 'reviews'} />
            <Figure value={repos.length} label={repos.length === 1 ? 'repository' : 'repositories'} />
            <Figure value={total('error')} label="errors found" />
            <Figure value={total('warning')} label="warnings found" />
            {reviewer && <Figure value={`${reviewer.reviewsToday} of ${reviewer.dailyLimit}`} label="used in 24 hours" />}
          </dl>
        </Sheet>
      )}

      {reviews === null ? !error && <Sheet><SkeletonRows label="Loading reviews" /></Sheet> : all.length === 0 ? (
        <Sheet>
          <EmptyState
            title="No reviews yet"
            action={<ButtonLink href={config.githubInstallUrl} newTab>Install the GitHub App</ButtonLink>}
          >
            Open a pull request on a connected repository and its review shows up here. You can also start one yourself with New review.
          </EmptyState>
        </Sheet>
      ) : (
        <Sheet>
          <div className="space-y-3 border-b border-line p-3 sm:p-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-0 flex-1 basis-60">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" aria-hidden />
                <input type="search" value={query} onChange={(e) => setFilter('q', e.target.value)} aria-label="Search reviews" placeholder="Search title, repository or number" className="field w-full pl-9" />
              </div>
              <select value={repo} onChange={(e) => setFilter('repo', e.target.value)} aria-label="Repository" className="field max-w-full flex-1 basis-44 sm:flex-none">
                <option value="">All repositories</option>
                {repos.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div role="group" aria-label="Show" className="flex flex-wrap gap-x-5 gap-y-1">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === view.id}
                  onClick={() => setFilter('view', v.id === 'all' ? '' : v.id)}
                  className={cn('border-b-2 py-1 text-sm font-medium', v.id === view.id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg')}
                >
                  {v.label} <span className="tabular-nums">{matching.filter(v.test).length}</span>
                </button>
              ))}
            </div>
          </div>
          {visible.length === 0 ? (
            <EmptyState title="Nothing matches" action={<Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>
              No review fits this search and these filters.
            </EmptyState>
          ) : (
            <ul>{visible.slice(0, limit).map((r) => <Row key={r.id} review={r} to={`${base}/reviews/${r.id}`} />)}</ul>
          )}
          {visible.length > limit && (
            <div className="border-t border-line p-3 text-center">
              <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>Show more ({visible.length - limit} left)</Button>
            </div>
          )}
        </Sheet>
      )}

      {creating && (
        <NewReviewDialog
          onClose={() => setCreating(false)}
          onCreated={(r) => { refresh(); navigate(`${base}/reviews/${r.id}`) }}
        />
      )}
    </>
  )
}
