import { useEffect, useState } from 'react'
import { Button, Logo, Sheet, Skeleton, SkeletonRows } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** The app's outline while it finds out who is signed in. Explains itself if that takes a while. */
export default function Loading({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const [slow, setSlow] = useState(false)
  useTitle('Loading')

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 2500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div>
      <header className="bg-bar text-on-bar">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Skeleton className="h-6 w-28 bg-on-bar/20" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div role="status" className="min-h-16">
          {failed ? (
            <>
              <h1 className="text-xl font-semibold">The server isn’t answering</h1>
              <p className="mt-1 max-w-xl text-sm text-muted">It didn’t wake up after several tries. Your reviews are safe; try again in a few minutes.</p>
              <Button className="mt-4" onClick={onRetry}>Try again</Button>
            </>
          ) : slow ? (
            <>
              <h1 className="text-xl font-semibold">Waking the server</h1>
              <p className="mt-1 max-w-xl text-sm text-muted">It sleeps when nobody is using it, so the first visit can take a minute or two. This page opens by itself.</p>
            </>
          ) : (
            <>
              <span className="sr-only">Loading</span>
              <Skeleton className="h-7 w-40" />
              <Skeleton className="mt-3 h-4 w-72 max-w-full" />
            </>
          )}
        </div>
        {!failed && <Sheet><SkeletonRows label="Loading reviews" /></Sheet>}
      </main>
    </div>
  )
}
