import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react'
import { Button, ButtonLink, CopyButton, EmptyState, Notice, Sheet, Skeleton, SkeletonRows, StatusText } from '../components/ui'
import Finding from '../components/Finding'
import { SEVERITIES, severityStyle } from '../lib/severity'
import { useDataSource } from '../lib/dataSource'
import { useReviewer } from '../lib/reviewer'
import { formatDateTime, formatDuration, formatRelative } from '../lib/formatDate'
import { lineUrl, splitSummary, toMarkdown } from '../lib/reviewText'
import { useTitle } from '../lib/useTitle'
import { cn } from '../lib/cn'
import type { Review, ReviewComment, Severity } from '../types'

function LineNumber({ review, comment }: { review: Review; comment: ReviewComment }) {
  const url = lineUrl(review, comment)
  const text = comment.lineNumber ?? 'file'
  return url
    ? <a href={url} target="_blank" rel="noopener noreferrer" title="Open this line on GitHub" className="font-medium text-brand underline underline-offset-2">{text}</a>
    : <>{text}</>
}

function Summary({ review }: { review: Review }) {
  const { text, skipped } = splitSummary(review.summary)
  if (!text) return null
  return (
    <Sheet>
      <div className="pad-row">
        <div className="pad-margin" />
        <div className="space-y-3 px-4 py-5">
          <h2 className="font-semibold">Summary</h2>
          <p className="max-w-2xl whitespace-pre-wrap leading-relaxed">{text}</p>
          {skipped.length > 0 && (
            <details className="text-sm text-muted">
              <summary className="cursor-pointer">{skipped.length} {skipped.length === 1 ? 'file was' : 'files were'} not reviewed</summary>
              <ul className="mt-2 space-y-1 break-all font-mono text-xs">{skipped.map((f) => <li key={f}>{f}</li>)}</ul>
            </details>
          )}
        </div>
      </div>
    </Sheet>
  )
}

function Findings({ review }: { review: Review }) {
  const [filter, setFilter] = useState<Severity | 'all'>('all')
  const comments = review.comments ?? []

  if (comments.length === 0) {
    return <Sheet><EmptyState title="No issues found">Claude had no comments on the lines it read.</EmptyState></Sheet>
  }

  const count = (s: Severity) => comments.filter((c) => c.severity === s).length
  const shown = comments.filter((c) => filter === 'all' || c.severity === filter)
  const files = [...new Set(shown.map((c) => c.filePath))]

  return (
    <section aria-label="Findings" className="space-y-4">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-x-5 gap-y-1">
        {(['all', ...SEVERITIES.filter((s) => count(s) > 0)] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            aria-pressed={filter === s}
            className={cn('border-b-2 py-1 text-sm font-medium', filter === s ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg')}
          >
            {s === 'all' ? `All ${comments.length}` : `${severityStyle[s].label} ${count(s)}`}
          </button>
        ))}
      </div>
      {files.map((file) => (
        <Sheet key={file}>
          <h2 className="break-all border-b border-line bg-subtle px-4 py-2.5 font-mono text-[13px] font-medium">{file || 'Whole change'}</h2>
          <ul>
            {shown.filter((c) => c.filePath === file).map((c) => (
              <li key={c.id} className="pad-row border-b border-line last:border-0">
                <span className="pad-margin pt-[1.15rem]"><LineNumber review={review} comment={c} /></span>
                <div className="min-w-0 px-4 py-4"><Finding severity={c.severity} comment={c.comment} suggestion={c.suggestion} /></div>
              </li>
            ))}
          </ul>
        </Sheet>
      ))}
    </section>
  )
}

export default function ReviewDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { base, getReview, createReview } = useDataSource()
  const { state: reviewer, refresh } = useReviewer()
  const [loaded, setLoaded] = useState<Review | null>(null)
  const [error, setError] = useState('')
  const [retrying, setRetrying] = useState(false)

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

  const retry = async () => {
    if (!review) return
    setRetrying(true)
    setError('')
    try {
      const next = await createReview(review.repoFullName, review.prNumber)
      refresh()
      navigate(`${base}/reviews/${next.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the review.')
    } finally {
      setRetrying(false)
    }
  }

  const back = (
    <Link to={`${base}/dashboard`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden /> All reviews
    </Link>
  )

  if (!review) {
    return error ? (
      <>
        {back}
        <Sheet>
          <EmptyState title="This review can’t be shown" action={<Button onClick={load}>Try again</Button>}>
            {error}{/[.!?]$/.test(error) ? '' : '.'} It may have been removed, or you may not have access to its repository.
          </EmptyState>
        </Sheet>
      </>
    ) : (
      <>
        {back}
        <div className="space-y-3"><Skeleton className="h-4 w-48" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4 w-64" /></div>
        <Sheet><SkeletonRows rows={3} label="Loading review" /></Sheet>
      </>
    )
  }

  const off = reviewer != null
    && (!reviewer.on || reviewer.repositories.some((r) => r.repository === review.repoFullName && !r.on))

  return (
    <>
      {back}
      <header className="space-y-4">
        <div>
          <p className="break-all font-mono text-[13px] text-muted">{review.repoFullName} #{review.prNumber}</p>
          <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight sm:text-3xl">{review.prTitle || 'Untitled pull request'}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <StatusText status={review.status} />
            <time dateTime={review.createdAt} title={formatDateTime(review.createdAt)}>{formatRelative(review.createdAt)}</time>
            {review.completedAt && <span>took {formatDuration(review.createdAt, review.completedAt)}</span>}
            <span>{review.requestedBy ? `started by @${review.requestedBy}` : 'started by the pull request'}</span>
            {review.headSha && <span className="font-mono text-[13px]">{review.headSha.slice(0, 7)}</span>}
          </p>
        </div>
        {!running && (
          <div className="flex flex-wrap gap-2">
            {review.prUrl && <ButtonLink href={review.prUrl} newTab>Open on GitHub <ExternalLink className="h-4 w-4" aria-hidden /></ButtonLink>}
            {(review.comments ?? []).length > 0 && <CopyButton text={toMarkdown(review)} label="Copy findings" />}
            <Button variant="secondary" onClick={retry} loading={retrying} disabled={off} title={off ? 'The reviewer is off for this repository' : undefined}>
              {!retrying && <RefreshCw className="h-4 w-4" aria-hidden />} Review again
            </Button>
          </div>
        )}
      </header>

      {error && <Notice>{error}</Notice>}
      {review.status === 'failed' && <Notice>{review.errorMessage ?? 'The review failed.'}</Notice>}
      {review.status === 'complete' && review.errorMessage && <Notice tone="warn">{review.errorMessage}</Notice>}

      {running ? (
        <>
          <p role="status" className="max-w-xl text-sm">
            {review.status === 'pending' ? 'Waiting for its turn.' : 'Claude is reading the change.'} This page updates by itself, and you can leave it.
          </p>
          <Sheet><SkeletonRows rows={3} label="Review in progress" /></Sheet>
        </>
      ) : (
        <>
          <Summary review={review} />
          {(review.status === 'complete' || (review.comments ?? []).length > 0) && <Findings key={review.id} review={review} />}
        </>
      )}
    </>
  )
}
