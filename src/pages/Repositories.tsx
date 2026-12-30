import { FolderGit2 } from 'lucide-react'
import { ButtonLink, Card, CardHeader, EmptyState, PageHeader, Switch } from '../components/ui'
import { PageWait } from '../components/WaitScreen'
import { useDataSource } from '../lib/dataSource'
import { config } from '../config/env'
import { cn } from '../lib/cn'
import { formatRelative } from '../lib/formatDate'
import { useReviewer } from '../lib/reviewer'
import { step } from '../lib/step'
import { useTitle } from '../lib/useTitle'

const STEPS = [
  { title: 'Install the GitHub App', text: 'Choose the repositories it can see. It reads code and writes pull request reviews, nothing else.' },
  { title: 'Open a pull request', text: 'New pull requests and new pushes are reviewed on their own. Drafts wait until they are marked ready.' },
  { title: 'Read the comments', text: 'They appear on the changed lines in GitHub, and here. Put [skip review] in a title to leave one out.' },
]

function Switches() {
  const { state, loading, changing, setRepository } = useReviewer()

  if (loading) return <PageWait title="Loading your repositories" />
  if (!state) return <Card><EmptyState mood="worried" title="Switches aren’t available">The server didn’t say which repositories are on. Reload the page to try again.</EmptyState></Card>
  if (state.repositories.length === 0) return <Card><EmptyState title="No repositories yet">A repository shows up here after its first review.</EmptyState></Card>

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {state.repositories.map((r, i) => (
        <li key={r.repository} className="card lift rise flex items-center gap-4 p-5" style={step(i)}>
          <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors', r.on && state.on ? 'bg-sun text-[#2a0d13]' : 'bg-muted/15 text-muted')}><FolderGit2 className="h-6 w-6" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-bold leading-tight">{r.repository}</p>
            <p className="text-sm font-semibold text-muted">
              {!r.on ? `Off${r.offBy && r.offSince ? `, turned off by @${r.offBy} ${formatRelative(r.offSince)}` : ''}`
                : !state.on ? 'Paused by the main switch'
                : 'Reviews every new pull request'}
            </p>
          </div>
          <Switch
            on={r.on}
            label={`Review ${r.repository}`}
            busy={changing === r.repository}
            disabled={!r.canChange}
            title={r.canChange ? undefined : 'You need write access to change this'}
            onChange={(on) => setRepository(r.repository, on)}
          />
        </li>
      ))}
    </ul>
  )
}

export default function Repositories() {
  const { base } = useDataSource()
  useTitle('Repositories')

  return (
    <>
      <PageHeader title="Repositories">
        Turn reviews off for one repository here, or for all of them with the switch at the top of the page.
      </PageHeader>
      <Switches />
      {/* the demo has no install button: it would open the real app on GitHub */}
      <Card className="rise" style={step(4)}>
        <CardHeader title="Connect another repository" action={!base && <ButtonLink href={config.githubInstallUrl} newTab>Install the GitHub App</ButtonLink>} />
        <ol className="grid gap-6 p-5 sm:p-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand font-display text-xl font-extrabold text-on-brand">{i + 1}</span>
              <p className="mt-3 font-display text-lg font-bold">{s.title}</p>
              <p className="mt-1 text-[15px] font-semibold text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="border-t border-line px-5 py-4 text-sm font-semibold text-muted sm:px-6">
          Only repository owners allowed on this server are reviewed. If a pull request is ignored, ask the person who runs it to add the owner.
        </p>
      </Card>
    </>
  )
}
