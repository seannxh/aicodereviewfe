import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FolderGit2, LayoutDashboard, ListChecks, LogOut, Play, Search, ShieldCheck } from 'lucide-react'
import Buddy from './Buddy'
import CommandPalette from './CommandPalette'
import ReviewerProvider from './ReviewerProvider'
import { Button, Logo, Notice, Skeleton, Switch, ThemeButton } from './ui'
import { logout } from '../api/auth'
import { useDataSource } from '../lib/dataSource'
import { EVERYTHING, useReviewer } from '../lib/reviewer'
import { formatRelative } from '../lib/formatDate'
import { cn } from '../lib/cn'
import type { User } from '../types'

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/reviews', label: 'Reviews', icon: ListChecks },
  { to: '/repositories', label: 'Repositories', icon: FolderGit2 },
  { to: '/rules', label: 'Rules', icon: ShieldCheck },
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

/** Buddy in the sidebar: awake while the reviewer is on, asleep while it is off. */
function BuddyCard() {
  const { state } = useReviewer()
  if (!state) return null
  const share = Math.min(100, (state.reviewsToday / Math.max(1, state.dailyLimit)) * 100)
  return (
    <div className="buddy-host rounded-3xl bg-white/10 p-4">
      <div className="flex items-center gap-3">
        <Buddy mood={state.on ? 'awake' : 'asleep'} className="h-12 w-12 shrink-0" />
        <p className="font-display text-lg font-bold leading-tight">{state.on ? 'On the lookout' : 'Taking a nap'}</p>
      </div>
      <p className="mt-3 text-sm font-bold">{state.reviewsToday} of {state.dailyLimit} reviews used today</p>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/15">
        <div className="grow-x h-full rounded-full bg-sun" style={{ width: `${share}%` }} />
      </div>
    </div>
  )
}

function MainSwitch() {
  const { state, loading, changing, setMain } = useReviewer()
  if (loading) return <Skeleton className="h-8 w-32 rounded-full" />
  if (!state) return null
  return (
    <div className="flex items-center gap-2.5">
      <span className="hidden whitespace-nowrap font-extrabold sm:inline" aria-hidden>Reviewer {state.on ? 'on' : 'off'}</span>
      <Switch
        on={state.on}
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
          <p className="font-display text-xl font-bold">The reviewer is off</p>
          <p className="text-fg">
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
  const { pathname } = useLocation()
  const [searching, setSearching] = useState(false)
  const links = [...NAV, ...(extraLink ? [{ ...extraLink, icon: Play }] : [])]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <ReviewerProvider>
      <a href="#main" className="sr-only z-50 rounded-xl bg-surface px-4 py-2 font-bold focus:not-sr-only focus:absolute">Skip to content</a>

      {/* a sidebar on wide screens, a tab bar at the bottom on phones */}
      <aside className="on-bar fixed inset-x-0 bottom-0 z-30 flex bg-bar text-on-bar lg:inset-y-0 lg:right-auto lg:w-64 lg:flex-col lg:p-5">
        <NavLink to={`${base}/dashboard`} aria-label="ReviewAI, overview" className="mb-8 hidden rounded-2xl lg:block"><Logo /></NavLink>
        <nav aria-label="Main" className="flex flex-1 justify-around gap-1 px-1 py-1.5 lg:flex-col lg:justify-start lg:p-0">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={`${base}${to}`}
              className={({ isActive }) => cn(
                'group flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-extrabold transition lg:flex-none lg:flex-row lg:gap-3 lg:px-4 lg:py-3 lg:text-base',
                isActive ? 'bg-sun text-[#2a0d13]' : 'hover:bg-white/10',
              )}
            >
              <Icon className="h-5 w-5 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110" strokeWidth={2.5} aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden lg:block"><BuddyCard /></div>
      </aside>

      <div className="pb-20 lg:pb-0 lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-2 px-4 sm:gap-3 sm:px-8">
            <Buddy className="h-10 w-10 shrink-0 lg:hidden" />
            <button
              type="button" onClick={() => setSearching(true)} aria-label="Search"
              className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 font-semibold text-muted transition hover:border-edge sm:max-w-sm"
            >
              <Search className="h-5 w-5 shrink-0" aria-hidden /> <span className="truncate">Search</span>
              <kbd className="ml-auto hidden rounded-lg bg-sun/30 px-2 py-0.5 font-sans text-xs font-extrabold text-fg sm:block">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <MainSwitch />
              <ThemeButton className="text-muted hover:bg-sun/30 hover:text-fg" />
              <img src={user.avatarUrl} alt="" title={`@${user.githubUsername}`} referrerPolicy="no-referrer" className="hidden h-10 w-10 rounded-2xl bg-sun/40 sm:block" />
              <button type="button" onClick={onSignOut} aria-label={signOutLabel} title={signOutLabel} className="grid h-11 w-11 place-items-center rounded-2xl text-muted transition hover:bg-sun/30 hover:text-fg active:scale-90">
                <LogOut className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
        </header>
        {notice && <p role="note" className="bg-sun/40 px-4 py-2 text-center text-sm font-bold sm:px-6">{notice}</p>}
        {/* the key replays the entrance on every page */}
        <main id="main" key={pathname} className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-8">
          <OffNotice />
          <Outlet context={user} />
        </main>
      </div>
      {searching && <CommandPalette onClose={() => setSearching(false)} />}
    </ReviewerProvider>
  )
}
