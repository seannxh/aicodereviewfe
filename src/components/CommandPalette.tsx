import { useEffect, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileCode2, LayoutDashboard, ListChecks, Search, ShieldCheck, FolderGit2 } from 'lucide-react'
import { Dialog } from './ui'
import { useDataSource } from '../lib/dataSource'
import { cn } from '../lib/cn'
import type { Review } from '../types'

const PAGES = [
  { to: '/dashboard', title: 'Overview', hint: 'Page', icon: LayoutDashboard },
  { to: '/reviews', title: 'Reviews', hint: 'Page', icon: ListChecks },
  { to: '/repositories', title: 'Repositories', hint: 'Page', icon: FolderGit2 },
  { to: '/rules', title: 'Review rules', hint: 'Page', icon: ShieldCheck },
]

/** Jump to any page or review from the keyboard. */
export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const { base, getReviews } = useDataSource()
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    getReviews().then(setReviews).catch(() => setReviews([]))
  }, [getReviews])

  const items = [
    ...PAGES,
    ...(reviews ?? []).map((r) => ({ to: `/reviews/${r.id}`, title: r.prTitle || 'Untitled pull request', hint: `${r.repoFullName} #${r.prNumber}`, icon: FileCode2 })),
  ].filter((i) => `${i.title} ${i.hint}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)

  const go = (to: string) => {
    onClose()
    navigate(`${base}${to}`)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const move = e.key === 'ArrowDown' ? 1 : -1
      setActive((active + move + items.length) % Math.max(1, items.length))
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault()
      go(items[active].to)
    }
  }

  return (
    <Dialog title="Jump to" onClose={onClose} wide>
      <div onKeyDown={onKeyDown}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-3 h-5 w-5 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0) }}
            aria-label="Search pages and reviews" placeholder="Title, repository or number" autoComplete="off"
            className="field w-full pl-12"
          />
        </div>
        <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto">
          {items.map((item, i) => (
            <li key={item.to}>
              <button
                type="button" onClick={() => go(item.to)} onMouseEnter={() => setActive(i)}
                className={cn('flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left', i === active && 'bg-sun/30')}
              >
                <item.icon className="h-5 w-5 shrink-0 text-brand" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-bold">{item.title}</span>
                <span className="shrink-0 text-xs font-bold text-muted">{item.hint}</span>
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-6 text-center font-semibold text-muted">{reviews ? 'Nothing matches that.' : 'Still loading your reviews.'}</li>}
        </ul>
      </div>
    </Dialog>
  )
}
