import type { ReactNode } from 'react'
import { EmptyState, Logo, Sheet } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** A whole page with one thing to say: not found, signed out. */
export default function Message({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  useTitle(title)
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:py-24">
      <Logo />
      <Sheet><EmptyState title={title} action={action}>{children}</EmptyState></Sheet>
    </main>
  )
}
