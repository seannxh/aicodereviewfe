import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { ArrowRight, CheckCheck, GitPullRequest, OctagonAlert, Timer, type LucideIcon } from 'lucide-react'
import CountUp from '../components/CountUp'
import NewReviewButton from '../components/NewReviewButton'
import ReviewRow from '../components/ReviewRow'
import Photo from '../components/Photo'
import { BarList, FindingsChart, Sparkline } from '../components/charts'
import { Button, ButtonLink, Card, CardHeader, EmptyState, Notice, Segmented, Skeleton } from '../components/ui'
import { config } from '../config/env'
import { useDataSource } from '../lib/dataSource'
import { averageSeconds, byRepository, daily, findingCount, greeting, inWindow, sum } from '../lib/stats'
import { step } from '../lib/step'
import { useReviews } from '../lib/useReviews'
import { useTitle } from '../lib/useTitle'
import type { Review, User } from '../types'

const PERIODS = [7, 14, 30].map((value) => ({ value, label: `${value} days` }))

const resolved = (r: Review) => r.counts.resolved ?? 0
const open = (r: Review) => Math.max(0, findingCount(r) - resolved(r))
const percentResolved = (reviews: Review[]) => {
  const all = sum(reviews, findingCount)
  return all === 0 ? 0 : Math.round((sum(reviews, resolved) / all) * 100)
}

function Figure({ index, icon: Icon, label, value, suffix, note, trend }: {
  index: number; icon: LucideIcon; label: string; value: number | null; suffix?: string; note: string; trend: number[]
}) {
  return (
    <div className="card lift rise flex flex-col justify-between overflow-hidden" style={step(index)}>
      <div className="p-4 pb-3 sm:p-5 sm:pb-3">
        <dt className="flex items-center gap-2 text-sm font-bold leading-tight text-muted sm:gap-2.5 sm:text-base">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sun/40 text-brand"><Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden /></span> {label}
        </dt>
        <dd className="mt-3 font-display text-4xl font-extrabold leading-none sm:text-5xl">{value === null ? '–' : <CountUp value={value} suffix={suffix} />}</dd>
        <dd className="mt-1.5 text-sm font-semibold text-muted">{note}</dd>
      </div>
      <Sparkline values={trend} />
    </div>
  )
}

function compare(now: number, before: number, days: number): string {
  if (now === before) return `Same as the ${days} days before`
  return `${Math.abs(now - before)} ${now > before ? 'more' : 'fewer'} than the ${days} days before`
}

function Numbers({ reviews, days }: { reviews: Review[]; days: number }) {
  const now = inWindow(reviews, days)
  const before = inWindow(reviews, days, 1)
  const perDay = daily(now, days)
  const errors = sum(now, (r) => r.counts.error)
  const waiting = sum(now, open)
  const durations = now.filter((r) => r.status === 'complete').map((r) => averageSeconds([r]) ?? 0).reverse()
  const repositories = byRepository(now).filter((r) => r.findings > 0).slice(0, 5)

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Figure index={1} icon={GitPullRequest} label="Reviews" value={now.length} trend={perDay.map((d) => d.reviews)} note={compare(now.length, before.length, days)} />
        <Figure index={2} icon={OctagonAlert} label="Errors caught" value={errors} trend={perDay.map((d) => d.error)} note={compare(errors, sum(before, (r) => r.counts.error), days)} />
        <Figure index={3} icon={CheckCheck} label="Findings handled" value={percentResolved(now)} suffix="%" note={waiting === 0 ? 'Nothing left open' : `${waiting} still open`} trend={perDay.map((d) => d.error + d.warning + d.suggestion)} />
        <Figure index={4} icon={Timer} label="Average review" value={averageSeconds(now)} suffix=" sec" note="From start to comments posted" trend={durations} />
      </dl>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="rise" style={step(5)}>
          <CardHeader title="Findings per day" hint={`Last ${days} days`} />
          <div className="p-5 sm:p-6"><FindingsChart days={perDay} /></div>
        </Card>
        <Card className="rise" style={step(6)}>
          <CardHeader title="Findings by repository" hint={`Last ${days} days`} />
          <div className="p-5 sm:p-6">
            {repositories.length === 0
              ? <p className="font-semibold text-muted">No findings in this period.</p>
              : <BarList rows={repositories.map((r) => ({ name: r.repository, value: r.findings }))} />}
          </div>
        </Card>
      </div>
    </>
  )
}

export default function Overview() {
  const user = useOutletContext<User | undefined>()
  const { base } = useDataSource()
  const { reviews, error, load } = useReviews()
  const [days, setDays] = useState(14)
  useTitle('Overview')

  const all = reviews ?? []
  const attention = all
    .filter((r) => r.status === 'failed' || (r.counts.error > 0 && open(r) > 0))
    .slice(0, 4)
  const name = user?.name?.split(' ')[0]

  return (
    <>
      <header className="rise on-bar relative isolate overflow-hidden rounded-3xl bg-bar text-on-bar shadow-xl">
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-3/5 sm:block" aria-hidden>
          <Photo className="h-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-bar via-bar/60 to-bar/10" />
        </div>
        <div className="p-6 sm:p-9">
          <h1 className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">{`${greeting()}${name ? `, ${name}` : ''}!`}</h1>
          <p className="mb-6 mt-3 max-w-md text-lg font-semibold leading-snug">
            AI help in the right place: your pull request. One last look over your code before it ships.
          </p>
          <NewReviewButton variant="sun" />
        </div>
      </header>

      {error && <Notice action={<Button variant="secondary" onClick={load}>Try again</Button>}>{error}</Notice>}

      {reviews === null ? !error && (
        <div role="status" aria-label="Loading overview" className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48 rounded-3xl" />)}</div>
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      ) : all.length === 0 ? (
        <Card>
          <EmptyState title="No reviews yet" action={<ButtonLink href={config.githubInstallUrl} newTab>Install the GitHub App</ButtonLink>}>
            Open a pull request on a connected repository and its review shows up here. You can also start one yourself with New review.
          </EmptyState>
        </Card>
      ) : (
        <>
          <Segmented label="Period" options={PERIODS} value={days} onChange={setDays} />
          <Numbers key={days} reviews={all} days={days} />
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="rise overflow-hidden" style={step(7)}>
              <CardHeader title="Needs attention" hint="Open errors and reviews that failed" />
              {attention.length === 0
                ? <EmptyState mood="happy" title="All caught up">No open errors and no failed reviews.</EmptyState>
                : <ul className="mt-3">{attention.map((r, i) => <ReviewRow key={r.id} review={r} index={i} compact />)}</ul>}
            </Card>
            <Card className="rise overflow-hidden" style={step(8)}>
              <CardHeader
                title="Recent reviews"
                hint="Newest first"
                action={<Link to={`${base}/reviews`} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-extrabold text-brand hover:underline">See all <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
              />
              <ul className="mt-3">{all.slice(0, 4).map((r, i) => <ReviewRow key={r.id} review={r} index={i} compact />)}</ul>
            </Card>
          </div>
        </>
      )}
    </>
  )
}
