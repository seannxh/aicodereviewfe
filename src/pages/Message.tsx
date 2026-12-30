import type { ReactNode } from 'react'
import { Card, EmptyState } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** A whole page with one thing to say: not found, signed out. */
export default function Message({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) {
  useTitle(title)
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <Card className="pop w-full max-w-xl"><EmptyState mood="worried" title={title} action={action}>{children}</EmptyState></Card>
    </main>
  )
}
