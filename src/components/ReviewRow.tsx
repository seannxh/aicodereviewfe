import { Link } from 'react-router-dom'
import { StatusPill, Tally } from './ui'
import { useDataSource } from '../lib/dataSource'
import { formatDateTime, formatRelative } from '../lib/formatDate'
import { cn } from '../lib/cn'
import { step } from '../lib/step'
import type { Review } from '../types'

/** One review in a list. The link covers the row, so the whole line can be pressed. */
export default function ReviewRow({ review, index = 0, compact }: { review: Review; index?: number; compact?: boolean }) {
  const { base } = useDataSource()
  return (
    <li className="rise group relative border-t border-line transition-colors first:border-0 hover:bg-subtle" style={step(Math.min(index, 10))}>
      <div className={cn('flex items-center gap-x-4 gap-y-2 px-5 py-4 sm:px-6', !compact && 'flex-wrap md:flex-nowrap')}>
        <span className="grid h-11 min-w-[3.25rem] shrink-0 place-items-center rounded-2xl bg-sun/40 px-2 font-display text-lg font-extrabold leading-none transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105">#{review.prNumber}</span>
        <div className="min-w-0 flex-1 basis-32">
          <Link to={`${base}/reviews/${review.id}`} className="block truncate text-base font-extrabold after:absolute after:inset-0">{review.prTitle || 'Untitled pull request'}</Link>
          <p className="truncate text-sm font-semibold text-muted">
            {review.repoFullName} · <time dateTime={review.createdAt} title={formatDateTime(review.createdAt)}>{formatRelative(review.createdAt)}</time>
          </p>
        </div>
        {review.status === 'complete' ? <Tally counts={review.counts} short={compact} /> : <StatusPill status={review.status} skipped={review.skipped} />}
      </div>
    </li>
  )
}
