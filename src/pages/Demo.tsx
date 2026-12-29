import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { Button, Tally } from '../components/ui'
import CodeSheet from '../components/CodeSheet'
import Finding from '../components/Finding'
import PublicHeader from '../components/PublicHeader'
import { demoReviews, type DemoReview } from '../lib/demoData'
import { useTitle } from '../lib/useTitle'
import { cn } from '../lib/cn'

const STAGES = ['Pull request opened', 'Reading the change', 'Claude reviews it', 'Posting comments']

type Phase = 'ready' | 'running' | 'done'

function Walkthrough({ review, stageMs }: { review: DemoReview; stageMs: number }) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (phase !== 'running') return
    const timer = setTimeout(() => {
      if (stage < STAGES.length - 1) setStage(stage + 1)
      else setPhase('done')
    }, stageMs)
    return () => clearTimeout(timer)
  }, [phase, stage, stageMs])

  const run = () => {
    setStage(0)
    setPhase('running')
  }

  const count = (severity: string) => review.findings.filter((f) => f.severity === severity).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[13px] text-muted">{review.repo} #{review.prNumber}</p>
          <h2 className="mt-0.5 text-xl font-semibold tracking-tight">{review.title}</h2>
        </div>
        {phase === 'running' ? (
          <p role="status" className="flex h-9 items-center gap-2 text-sm font-medium text-info">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {STAGES[stage]}
          </p>
        ) : (
          <Button onClick={run}>{phase === 'done' ? 'Run it again' : 'Run review'}</Button>
        )}
      </div>

      {phase === 'done' && (
        <div className="space-y-2">
          <p className="max-w-2xl leading-relaxed">{review.summary}</p>
          <Tally counts={{ error: count('error'), warning: count('warning'), suggestion: count('suggestion') }} />
        </div>
      )}

      <CodeSheet
        file={review.file}
        lines={review.code.map((text, i) => {
          const number = review.firstLine + i
          const findings = phase === 'done' ? review.findings.filter((f) => f.line === number) : []
          return {
            number, text,
            note: findings.length > 0 && findings.map((f) => <Finding key={f.comment} severity={f.severity} comment={f.comment} suggestion={f.suggestion} />),
          }
        })}
      />
    </div>
  )
}

/** Public, self-contained walkthrough: no sign-in, no server, no AI calls. */
export default function Demo({ stageMs = 700 }: { stageMs?: number }) {
  const [selected, setSelected] = useState(demoReviews[0].id)
  const review = demoReviews.find((r) => r.id === selected) ?? demoReviews[0]
  useTitle('Walkthrough')

  return (
    <div>
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
        <div className="space-y-4">
          <Link to="/demo/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Demo reviews
          </Link>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Watch one review run</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed">
              Pick a sample and run it. The comments here were written in advance. On a connected repository, Claude writes them and they land on the pull request.
            </p>
          </div>
          <div role="tablist" aria-label="Sample pull requests" className="flex flex-wrap gap-x-5 gap-y-1">
            {demoReviews.map((r) => (
              <button key={r.id} type="button" role="tab" aria-selected={r.id === selected} onClick={() => setSelected(r.id)}
                className={cn('border-b-2 py-1 text-sm font-medium', r.id === selected ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg')}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <Walkthrough key={review.id} review={review} stageMs={stageMs} />
      </main>
    </div>
  )
}
