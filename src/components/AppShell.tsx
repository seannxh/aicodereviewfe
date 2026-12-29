import { NavLink, Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Button, Logo, Notice, Skeleton, Switch, ThemeButton } from './ui'
import ReviewerProvider from './ReviewerProvider'
import { logout } from '../api/auth'
import { useDataSource } from '../lib/dataSource'
import { EVERYTHING, useReviewer } from '../lib/reviewer'
import { formatRelative } from '../lib/formatDate'
import { cn } from '../lib/cn'
import type { User } from '../types'

const NAV = [
  { to: '/dashboard', label: 'Reviews' },
  { to: '/repositories', label: 'Repositories' },
]

async function signOutOfServer() {
  try {
    await logout()
  } finally {
    // full reload so no signed-in state survives
    window.location.assign('/')
  }
}

interface ShellProps {
  user: User
  /** Defaults to ending the server session. */
  onSignOut?: () => void
  signOutLabel?: string
  notice?: string
  /** Extra link in the navigation, used by the demo. */
  extraLink?: { to: string; label: string }
}

function MainSwitch() {
  const { state, loading, changing, setMain } = useReviewer()
  if (loading) return <Skeleton className="h-6 w-28 bg-on-bar/20" />
  if (!state) return null
  return (
    <div className="flex items-center gap-2.5">
      <span className="whitespace-nowrap text-sm font-medium" aria-hidden>
        <span className="hidden sm:inline">Reviewer {state.on ? 'on' : 'off'}</span>
        <span className="sm:hidden">{state.on ? 'On' : 'Off'}</span>
      </span>
      <Switch
        on={state.on}
        onBar
        label="Reviewer"
        busy={changing === EVERYTHING}
        disabled={!state.canChange}
        title={!state.canChange ? 'Only the owner can turn the reviewer on or off' : state.on ? 'Turn the reviewer off' : 'Turn the reviewer on'}
        onChange={setMain}
      />
    </div>
  )
}

function OffNotice() {
  const { state, error, changing, setMain } = useReviewer()
  return (
    <>
      {error && <Notice>{error}</Notice>}
      {state && !state.on && (
        <Notice
          tone="warn"
          action={state.canChange && <Button onClick={() => setMain(true)} loading={changing === EVERYTHING}>Turn it on</Button>}
        >
          <p className="font-semibold">The reviewer is off</p>
          <p className="mt-0.5 text-fg">
            New pull requests aren’t reviewed and Claude isn’t called.
            {state.offBy && state.offSince && ` Turned off by @${state.offBy} ${formatRelative(state.offSince)}.`}
          </p>
        </Notice>
      )}
    </>
  )
}

export default function AppShell({ user, onSignOut = signOutOfServer, signOutLabel = 'Sign out', notice, extraLink }: ShellProps) {
  const { base } = useDataSource()
  const links = [...NAV, ...(extraLink ? [extraLink] : [])]

  return (
    <ReviewerProvider>
      <a href="#main" className="sr-only z-50 bg-surface px-4 py-2 focus:not-sr-only focus:absolute">Skip to content</a>
      <header className="on-bar bg-bar text-on-bar">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:flex-nowrap sm:px-6">
          <NavLink to={`${base}/dashboard`} aria-label="ReviewAI, all reviews" className="flex h-14 items-center"><Logo /></NavLink>
          <nav aria-label="Main" className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto border-t border-on-bar/20 px-2 sm:order-none sm:mx-0 sm:w-auto sm:border-0 sm:px-0">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={`${base}${to}`}
                className={({ isActive }) => cn(
                  'flex h-11 items-center whitespace-nowrap border-b-[3px] px-2 pt-[3px] text-sm font-medium sm:h-14',
                  isActive ? 'border-on-bar' : 'border-transparent text-on-bar/80 hover:text-on-bar',
                )}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <MainSwitch />
            <ThemeButton className="ml-1 hover:bg-on-bar/15" />
            <img src={user.avatarUrl} alt="" title={`@${user.githubUsername}`} referrerPolicy="no-referrer" className="h-7 w-7 rounded-sm bg-on-bar/20" />
            <button type="button" onClick={onSignOut} aria-label={signOutLabel} title={signOutLabel} className="grid h-9 w-9 place-items-center rounded hover:bg-on-bar/15">
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </header>
      {notice && <p role="note" className="border-b border-edge bg-subtle px-4 py-2 text-center text-sm sm:px-6">{notice}</p>}
      <main id="main" className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <OffNotice />
        <Outlet />
      </main>
    </ReviewerProvider>
  )
}
