import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react'
import Buddy from '../components/Buddy'
import FindingCard from '../components/FindingCard'
import RetryButton from '../components/RetryButton'
import { PageWait, WaitWhile } from '../components/WaitScreen'
import { Ring } from '../components/charts'
import { Button, ButtonLink, Card, CopyButton, EmptyState, Notice, Segmented, SkeletonRows, StatusPill, Tally } from '../components/ui'
import { SEVERITIES, severityStyle } from '../lib/severity'
import { useDataSource } from '../lib/dataSource'
import { useReviewer } from '../lib/reviewer'
import { formatDateTime, formatDuration, formatRelative } from '../lib/formatDate'
import { splitSummary, toMarkdown } from '../lib/reviewText'
import { step } from '../lib/step'
import { useTitle } from '../lib/useTitle'
import type { Resolution, Review, Severity, Snippet } from '../types'

function Summary({ review }: { review: Review }) {
  const { text, skipped } = splitSummary(review.summary)
  if (!text) return null
  return (
    <Card className="rise space-y-3 p-5 sm:p-6">
      <h2 className="text-xl font-bold">Summary</h2>
      <p className="whitespace-pre-wrap text-base font-semibold leading-relaxed">{text}</p>
      {skipped.length > 0 && (
        <details className="text-sm font-semibold text-muted">
          <summary className="cursor-pointer">{skipped.length} {skipped.length === 1 ? 'file was' : 'files were'} not reviewed</summary>
          <ul className="mt-2 space-y-1 break-all font-mono text-xs">{skipped.map((f) => <li key={f}>{f}</li>)}</ul>
        </details>
      )}
    </Card>
  )
}

function Findings({ review, code, saving, onResolve }: {
  review: Review; code: Record<string, Snippet>; saving: string | null
  onResolve: (commentId: string, resolution: Resolution | 'open') => void
}) {
  const [filter, setFilter] = useState<Severity | 'all'>('all')
  const comments = review.comments ?? []

  if (comments.length === 0) {
    return <Card><EmptyState mood="happy" title="No issues found">Claude had no comments on the lines it read.</EmptyState></Card>
  }

  const count = (s: Severity) => comments.filter((c) => c.severity === s).length
  const shown = comments.filter((c) => filter === 'all' || c.severity === filter)

  return (
    <section aria-label="Findings" className="space-y-4">
      <Segmented
        label="Show" value={filter} onChange={setFilter}
        options={(['all', ...SEVERITIES.filter((s) => count(s) > 0)] as const).map((s) => ({
          value: s, label: s === 'all' ? `All ${comments.length}` : `${severityStyle[s].label} ${count(s)}`,
        }))}
      />
      <ul className="space-y-4">
        {shown.map((c, i) => (
          <FindingCard
            key={c.id} review={review} comment={c} snippet={code[c.id]} index={i} busy={saving === c.id}
            onResolve={(resolution) => onResolve(c.id, resolution)}
          />
        ))}
      </ul>
    </section>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="font-semibold text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right font-extrabold">{children}</dd>
    </div>
  )
}

function Details({ review }: { review: Review }) {
  const comments = review.comments ?? []
  const handled = comments.filter((c) => c.resolution).length
  return (
    <Card className="rise p-5 sm:p-6 lg:sticky lg:top-24" style={step(3)}>
      {comments.length > 0 && (
        <div className="mb-5 flex items-center gap-4 border-b border-line pb-5">
          <Ring value={handled} total={comments.length} label="findings handled" />
          <p className="font-display text-lg font-bold leading-tight">{handled === comments.length ? 'All handled. Nice work!' : 'findings handled'}</p>
        </div>
      )}
      <h2 className="sr-only">Details</h2>
      <dl className="space-y-3 text-[15px]">
        <Fact label={review.skipped ? 'Skipped' : 'Started'}><time dateTime={review.createdAt} title={formatDateTime(review.createdAt)}>{formatRelative(review.createdAt)}</time></Fact>
        {review.completedAt && !review.skipped && <Fact label="Took">{formatDuration(review.createdAt, review.completedAt)}</Fact>}
        {!review.skipped && <Fact label="Started by">{review.requestedBy ? `@${review.requestedBy}` : 'the pull request'}</Fact>}
        {review.headSha && <Fact label="Commit"><span className="font-mono text-[13px]">{review.headSha.slice(0, 7)}</span></Fact>}
      </dl>
    </Card>
  )
}

/** A review that stopped early or never ran. Each run is paid for, so only a click starts one. */
function Unfinished({ review, off, retrying, onRetry }: { review: Review; off: boolean; retrying: boolean; onRetry: () => void }) {
  const reason = review.errorMessage || (review.skipped ? 'It was not reviewed.' : 'The review failed.')
  return (
    <Card className="rise">
      <div role="alert">
        <EmptyState
          mood="worried"
          title={review.skipped ? 'This pull request was skipped' : 'This review didn’t finish'}
          action={(
            <Button onClick={onRetry} loading={retrying} disabled={off}>
              {!retrying && <RefreshCw className="h-4 w-4" aria-hidden />} {review.skipped ? 'Review it now' : 'Retry review'}
            </Button>
          )}
        >
          {reason}{/[.!?]$/.test(reason) ? '' : '.'}{' '}
          {off ? 'The reviewer is off for this repository, so turn it on first.' : `It won’t ${review.skipped ? 'start' : 'try again'} by itself.`}
        </EmptyState>
      </div>
    </Card>
  )
}

export default function ReviewDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { base, getReview, getCode, createReview, resolveFinding } = useDataSource()
  const { state: reviewer, refresh } = useReviewer()
  const [loaded, setLoaded] = useState<Review | null>(null)
  const [error, setError] = useState('')
  const [retrying, setRetrying] = useState(false)
  const [code, setCode] = useState<Record<string, Snippet>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const load = useCallback(
    () => getReview(id)
      .then((r) => { setLoaded(r); setError('') })
      .catch((e: Error) => setError(e.message)),
    [id, getReview],
  )

  useEffect(() => { load() }, [load])

  // ignore a previously viewed review while the new one loads
  const review = loaded?.id === id ? loaded : null
  const running = review?.status === 'pending' || review?.status === 'processing'
  useTitle(review ? `${review.repoFullName} #${review.prNumber}` : 'Review')

  useEffect(() => {
    if (!running) return
    const timer = setInterval(load, 4000)
    return () => clearInterval(timer)
  }, [running, load])

  // the code is a bonus: without it, the findings still say which line they mean
  const hasFindings = (review?.comments ?? []).length > 0
  useEffect(() => {
    if (!hasFindings) return
    let stopped = false
    getCode(id).then((c) => { if (!stopped && c) setCode(c) }).catch(() => {})
    return () => { stopped = true }
  }, [hasFindings, id, getCode])

  const resolve = async (commentId: string, resolution: Resolution | 'open') => {
    setSaving(commentId)
    setError('')
    try {
      setLoaded(await resolveFinding(id, commentId, resolution))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that.')
    } finally {
      setSaving(null)
    }
  }

  const retry = async () => {
    if (!review) return
    setRetrying(true)
    setError('')
    try {
      const next = await createReview(review.repoFullName, review.prNumber)
      refresh()
      // the new review takes a skipped entry's place, so Back must not lead there
      navigate(`${base}/reviews/${next.id}`, { replace: review.skipped })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the review.')
    } finally {
      setRetrying(false)
    }
  }

  const back = (
    <Link to={`${base}/reviews`} className="inline-flex items-center gap-1.5 rounded-xl font-extrabold text-brand hover:underline">
      <ArrowLeft className="h-5 w-5" aria-hidden /> All reviews
    </Link>
  )

  if (!review) {
    return error ? (
      <>
        {back}
        <Card>
          <EmptyState mood="worried" title="This review can’t be shown" action={<RetryButton load={load} />}>
            {error}{/[.!?]$/.test(error) ? '' : '.'} It may have been removed, or you may not have access to its repository.
          </EmptyState>
        </Card>
      </>
    ) : (
      <>
        {back}
        <PageWait title="Opening the review" />
      </>
    )
  }

  const off = reviewer != null
    && (!reviewer.on || reviewer.repositories.some((r) => r.repository === review.repoFullName && !r.on))

  return (
    <>
      {back}
      <header className="rise space-y-4">
        <div>
          <p className="break-all font-bold text-muted">{review.repoFullName} #{review.prNumber}</p>
          <h1 className="mt-1 break-words text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{review.prTitle || 'Untitled pull request'}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusPill status={review.status} skipped={review.skipped} />
            {review.status === 'complete' && <Tally counts={review.counts} />}
          </div>
        </div>
        {!running && (
          <div className="flex flex-wrap gap-2">
            {review.prUrl && <ButtonLink href={review.prUrl} newTab>Open on GitHub <ExternalLink className="h-4 w-4" aria-hidden /></ButtonLink>}
            {hasFindings && <CopyButton text={toMarkdown(review)} label="Copy findings" />}
            {review.status === 'complete' && (
              <Button variant="secondary" onClick={retry} loading={retrying} disabled={off} title={off ? 'The reviewer is off for this repository' : undefined}>
                {!retrying && <RefreshCw className="h-4 w-4" aria-hidden />} Review again
              </Button>
            )}
          </div>
        )}
      </header>

      {error && <Notice>{error}</Notice>}
      {review.status === 'complete' && review.errorMessage && <Notice tone="warn">{review.errorMessage}</Notice>}

      {running ? (
        <Card>
          <div role="status" className="flex flex-col items-center px-6 pb-4 pt-14 text-center">
            <Buddy mood="busy" className="h-28 w-28" />
            <p className="mt-6 font-display text-2xl font-bold">{review.status === 'pending' ? 'Waiting for its turn' : 'Claude is reading the change'}</p>
            <p className="mt-1 font-semibold text-muted">This page updates by itself, and you can leave it.</p>
          </div>
          <SkeletonRows rows={3} label="Review in progress" />
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            {review.status === 'failed' && <Unfinished review={review} off={off} retrying={retrying} onRetry={retry} />}
            <Summary review={review} />
            {(review.status === 'complete' || hasFindings) && <Findings key={review.id} review={review} code={code} saving={saving} onResolve={resolve} />}
          </div>
          <Details review={review} />
        </div>
      )}
      <WaitWhile on={retrying} title="Starting the review" />
      <WaitWhile on={saving !== null} title="Saving your change" />
    </>
  )
}
