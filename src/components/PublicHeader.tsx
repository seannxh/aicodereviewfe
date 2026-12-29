import { Link } from 'react-router-dom'
import { Logo, ThemeButton } from './ui'
import { config } from '../config/env'

export default function PublicHeader({ home = '/' }: { home?: string }) {
  return (
    <header className="on-bar bg-bar text-on-bar">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to={home} aria-label="ReviewAI home"><Logo /></Link>
        <div className="flex items-center gap-2">
          <ThemeButton className="hover:bg-on-bar/15" />
          <a href={config.githubLoginUrl} className="inline-flex h-9 items-center rounded border border-on-bar/60 px-3.5 text-sm font-medium hover:bg-on-bar/15">Sign in</a>
        </div>
      </div>
    </header>
  )
}
