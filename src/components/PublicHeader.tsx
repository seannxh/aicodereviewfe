import { Link } from 'react-router-dom'
import { ButtonLink, Logo, ThemeButton } from './ui'
import { config } from '../config/env'

export default function PublicHeader() {
  return (
    <header className="on-bar sticky top-0 z-20 bg-bar text-on-bar">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link to="/" aria-label="ReviewAI home" className="rounded-2xl"><Logo /></Link>
        <div className="flex items-center gap-2">
          <ThemeButton className="hover:bg-white/10" />
          <ButtonLink href={config.githubLoginUrl} variant="sun">Sign in</ButtonLink>
        </div>
      </div>
    </header>
  )
}
