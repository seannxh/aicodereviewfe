import { useEffect, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import Buddy from './Buddy'
import CodeSheet from './CodeSheet'
import Finding from './Finding'
import { Button, Tally } from './ui'
import type { DemoReview } from '../lib/demoData'

const STAGES = ['Pull request opened', 'Reading the change', 'Claude reviews it', 'Posting comments']

type Phase = 'ready' | 'running' | 'done'

/** Plays one sample review from start to finish. */
export default function Walkthrough({ review, stageMs = 700 }: { review: DemoReview; stageMs?: number }) {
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
  const progress = phase === 'ready' ? 0 : phase === 'done' ? 100 : ((stage + 1) / (STAGES.length + 1)) * 100

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <Buddy mood={phase === 'running' ? 'busy' : phase === 'done' ? 'happy' : 'awake'} className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-xl font-bold leading-tight">{review.title}</h3>
          <p role="status" className="font-semibold text-muted">{phase === 'running' ? `${STAGES[stage]}…` : `${review.repo} #${review.prNumber}`}</p>
        </div>
        <Button onClick={run} disabled={phase === 'running'}>
          {phase === 'done' ? <><RotateCcw className="h-4 w-4" strokeWidth={3} aria-hidden /> Run it again</> : <><Play className="h-4 w-4" fill="currentColor" aria-hidden /> Run review</>}
        </Button>
      </div>
      <div className="h-1.5 bg-sun/25" aria-hidden><div className="h-full bg-sun transition-[width] duration-700" style={{ width: `${progress}%` }} /></div>
      {phase === 'done' && (
        <div className="space-y-3 p-5 sm:p-6">
          <p className="text-base font-semibold leading-relaxed">{review.summary}</p>
          <Tally counts={{ error: count('error'), warning: count('warning'), suggestion: count('suggestion') }} />
        </div>
      )}
      <CodeSheet
        file={review.file}
        lines={review.code.map((text, i) => {
          const number = review.firstLine + i
          const findings = phase === 'done' ? review.findings.filter((f) => f.line === number) : []
          return {
            number, text, marked: findings.length > 0,
            note: findings.length > 0 && findings.map((f) => <Finding key={f.comment} severity={f.severity} comment={f.comment} suggestion={f.suggestion} />),
          }
        })}
      />
    </div>
  )
}
