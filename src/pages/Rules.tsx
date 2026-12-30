import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import RetryButton from '../components/RetryButton'
import { PageWait, WaitWhile } from '../components/WaitScreen'
import { Button, Card, CardHeader, EmptyState, Notice, PageHeader, Segmented, SeverityPill } from '../components/ui'
import { ApiError } from '../api/http'
import { draft } from '../lib/draft'
import { useDataSource } from '../lib/dataSource'
import { SEVERITIES } from '../lib/severity'
import { step } from '../lib/step'
import { useTitle } from '../lib/useTitle'
import type { Rules as RulesType, Severity, User } from '../types'

const MAX = 2000

const IDEAS = [
  { label: 'Security first', text: 'Look hardest at sign-in, permissions and user input.' },
  { label: 'Ask for tests', text: 'Point out changed behaviour that has no test.' },
  { label: 'Skip style', text: 'Don’t comment on naming or formatting.' },
  { label: 'Plain words', text: 'Explain each problem in simple words a junior developer would follow.' },
  { label: 'Watch speed', text: 'Flag slow queries and work repeated inside loops.' },
]

const LEVELS: { value: Severity; label: string }[] = [
  { value: 'suggestion', label: 'Everything' },
  { value: 'warning', label: 'Warnings and errors' },
  { value: 'error', label: 'Errors only' },
]

function RulesForm({ initial }: { initial: RulesType }) {
  const { saveRules } = useDataSource()
  const owner = useOutletContext<User | undefined>()?.githubUsername ?? ''
  const [saved, setSaved] = useState(initial)
  const [rules, setRules] = useState(() => draft.read(owner) ?? initial)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [error, setError] = useState('')
  const changed = rules.instructions !== saved.instructions || rules.minSeverity !== saved.minSeverity

  const change = (next: Partial<RulesType>) => {
    setRules({ ...rules, ...next })
    setJustSaved(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const result = await saveRules(rules)
      setSaved(result)
      setRules(result)
      setJustSaved(true)
      draft.drop(owner)
    } catch (err) {
      // an expired sign-in replaces this page, so keep the text for when they are back
      if (err instanceof ApiError && err.status === 401) draft.keep(owner, rules)
      setError(err instanceof Error ? err.message : 'Could not save the rules.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card className="rise" style={step(1)}>
        <CardHeader title="Your instructions" hint="Added to what Claude is told before each review" />
        <div className="space-y-4 p-5 sm:p-6">
          <textarea
            aria-label="Instructions" rows={7} maxLength={MAX} value={rules.instructions}
            onChange={(e) => change({ instructions: e.target.value })}
            placeholder="For example: we use Postgres. Flag any query without a limit."
            className="field h-auto w-full resize-y py-3 leading-relaxed"
          />
          <p className="text-right text-sm font-bold tabular-nums text-muted">{rules.instructions.length} of {MAX}</p>
          <div className="flex flex-wrap gap-2">
            {IDEAS.map((idea) => {
              const used = rules.instructions.includes(idea.text)
              const next = [rules.instructions.trimEnd(), idea.text].filter(Boolean).join('\n')
              return (
                <Button key={idea.label} variant="secondary" small disabled={used || next.length > MAX} title={idea.text} onClick={() => change({ instructions: next })}>
                  {used ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />} {idea.label}
                </Button>
              )
            })}
          </div>
        </div>
      </Card>
      <Card className="rise" style={step(2)}>
        <CardHeader title="What to report" hint="Anything less serious is left out" />
        <div className="space-y-4 p-5 sm:p-6">
          <Segmented label="What to report" options={LEVELS} value={rules.minSeverity} onChange={(minSeverity) => change({ minSeverity })} />
          <div className="flex flex-wrap items-center gap-2 font-semibold text-muted">
            You’ll see {SEVERITIES.slice(0, SEVERITIES.indexOf(rules.minSeverity) + 1).map((s) => <SeverityPill key={s} severity={s} />)}
          </div>
        </div>
      </Card>
      {error && <Notice>{error}</Notice>}
      <div className="flex items-center gap-4">
        <Button type="submit" loading={saving} disabled={!changed}>Save rules</Button>
        <p role="status" className="font-bold text-ok">{justSaved && !changed ? 'Saved. The next review uses them.' : ''}</p>
      </div>
      <WaitWhile on={saving} title="Saving your rules" />
    </form>
  )
}

export default function Rules() {
  const { getRules } = useDataSource()
  const [rules, setRules] = useState<RulesType | null>(null)
  const [error, setError] = useState('')
  useTitle('Review rules')

  const load = useCallback(
    () => getRules()
      .then((r) => { setRules(r); setError('') })
      .catch((e: Error) => setError(e.message)),
    [getRules],
  )

  useEffect(() => { load() }, [load])

  return (
    <>
      <PageHeader title="Review rules">Tell the reviewer what your team cares about. The rules apply to every repository.</PageHeader>
      {rules ? <RulesForm initial={rules} /> : (
        error
          ? <Card><EmptyState mood="worried" title="The rules can’t be shown" action={<RetryButton load={load} />}>{error}</EmptyState></Card>
          : <PageWait title="Loading your rules" />
      )}
    </>
  )
}
