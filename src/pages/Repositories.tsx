import { ButtonLink, EmptyState, Sheet, SkeletonRows, Switch } from '../components/ui'
import { useReviewer } from '../lib/reviewer'
import { formatRelative } from '../lib/formatDate'
import { useTitle } from '../lib/useTitle'
import { config } from '../config/env'

const STEPS = [
  { title: 'Install the GitHub App', text: 'Choose the repositories it can see. It reads code and writes pull request reviews, nothing else.' },
  { title: 'Open a pull request', text: 'New pull requests and new pushes are reviewed on their own. Drafts wait until they are marked ready.' },
  { title: 'Read the comments', text: 'They appear on the changed lines in GitHub, and here. Put [skip review] in a title to leave one out.' },
]

function Switches() {
  const { state, loading, changing, setRepository } = useReviewer()

  if (loading) return <SkeletonRows rows={3} label="Loading repositories" />
  if (!state) return <EmptyState title="Switches aren’t available">The server didn’t say which repositories are on. Reload the page to try again.</EmptyState>
  if (state.repositories.length === 0) return <EmptyState title="No repositories yet">A repository shows up here after its first review.</EmptyState>

  return (
    <ul>
      {state.repositories.map((r) => (
        <li key={r.repository} className="flex items-center justify-between gap-4 border-b border-line px-4 py-4 last:border-0 sm:px-6">
          <div className="min-w-0">
            <p className="truncate font-mono text-sm font-medium">{r.repository}</p>
            <p className="mt-0.5 text-sm text-muted">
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
  useTitle('Repositories')

  return (
    <>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Repositories</h1>
        <p className="mt-2 max-w-2xl text-sm">Turn reviews off for one repository here, or for all of them with the switch at the top of the page.</p>
      </div>
      <Sheet><Switches /></Sheet>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        <h2 className="text-xl font-semibold tracking-tight">Connect another repository</h2>
        <ButtonLink href={config.githubInstallUrl} newTab>Install the GitHub App</ButtonLink>
      </div>
      <Sheet>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.title} className="pad-row border-b border-line last:border-0">
              <span className="pad-margin pt-[1.15rem]">{i + 1}</span>
              <div className="px-4 py-4">
                <p className="font-medium">{step.title}</p>
                <p className="mt-0.5 max-w-2xl text-sm text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Sheet>
      <p className="max-w-2xl text-sm">
        Only repository owners allowed on this server are reviewed. If a pull request is ignored, ask the person who runs it to add the owner.
      </p>
    </>
  )
}
