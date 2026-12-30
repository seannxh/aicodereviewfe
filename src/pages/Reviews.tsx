import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Search } from 'lucide-react'
import NewReviewButton from '../components/NewReviewButton'
import RetryButton from '../components/RetryButton'
import ReviewRow from '../components/ReviewRow'
import { Button, ButtonLink, Card, EmptyState, Notice, PageHeader, Segmented } from '../components/ui'
import { PageWait } from '../components/WaitScreen'
import { config } from '../config/env'
import { download, reviewsToCsv } from '../lib/csv'
import { isRunning, useReviews } from '../lib/useReviews'
import { useTitle } from '../lib/useTitle'
import type { Review } from '../types'

const PAGE = 15

const VIEWS: { id: string; label: string; test: (r: Review) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'errors', label: 'With errors', test: (r) => r.counts.error > 0 },
  { id: 'running', label: 'Running', test: isRunning },
  { id: 'failed', label: 'Failed', test: (r) => r.status === 'failed' && !r.skipped },
  { id: 'skipped', label: 'Skipped', test: (r) => r.skipped === true },
]

export default function Reviews() {
  const { reviews, error, load } = useReviews()
  const [limit, setLimit] = useState(PAGE)
  const [params, setParams] = useSearchParams()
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

  const all = useMemo(() => reviews ?? [], [reviews])
  const repos = useMemo(() => [...new Set(all.map((r) => r.repoFullName))].sort(), [all])
  const matching = all.filter((r) =>
    (!repo || r.repoFullName === repo)
    && `${r.prTitle} ${r.repoFullName} #${r.prNumber}`.toLowerCase().includes(query.trim().toLowerCase()))
  const visible = matching.filter(view.test)

  return (
    <>
      <PageHeader
        title="Reviews"
        action={(
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={visible.length === 0} onClick={() => download('reviews.csv', reviewsToCsv(visible))}>
              <Download className="h-5 w-5" aria-hidden /> Export CSV
            </Button>
            <NewReviewButton />
          </div>
        )}
      >
        Every pull request Claude has read.
      </PageHeader>

      {error && <Notice action={<RetryButton variant="secondary" load={load} />}>{error}</Notice>}

      {reviews === null ? !error && <PageWait title="Loading your reviews" /> : all.length === 0 ? (
        <Card>
          <EmptyState title="No reviews yet" action={<ButtonLink href={config.githubInstallUrl} newTab>Install the GitHub App</ButtonLink>}>
            Open a pull request on a connected repository and its review shows up here. You can also start one yourself with New review.
          </EmptyState>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="space-y-4 border-b border-line p-5 sm:p-6">
            <div className="flex flex-wrap gap-3">
              <div className="relative min-w-0 flex-1 basis-60">
                <Search className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-muted" aria-hidden />
                <input type="search" value={query} onChange={(e) => setFilter('q', e.target.value)} aria-label="Search reviews" placeholder="Title, repository or number" className="field w-full pl-12" />
              </div>
              <select value={repo} onChange={(e) => setFilter('repo', e.target.value)} aria-label="Repository" className="field max-w-full flex-1 basis-44 sm:flex-none">
                <option value="">All repositories</option>
                {repos.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <Segmented
              label="Show" value={view.id} onChange={(id) => setFilter('view', id === 'all' ? '' : id)}
              options={VIEWS.map((v) => ({ value: v.id, label: `${v.label} ${matching.filter(v.test).length}` }))}
            />
          </div>
          {visible.length === 0 ? (
            <EmptyState mood="worried" title="Nothing matches" action={<Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>
              No review fits this search and these filters.
            </EmptyState>
          ) : (
            <ul>{visible.slice(0, limit).map((r, i) => <ReviewRow key={r.id} review={r} index={i % PAGE} />)}</ul>
          )}
          {visible.length > limit && (
            <div className="border-t border-line p-4 text-center">
              <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>Show more ({visible.length - limit} left)</Button>
            </div>
          )}
        </Card>
      )}
    </>
  )
}
