import { useEffect, useState } from 'react'
import Buddy from '../components/Buddy'
import { Button } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** Shown while the app finds out who is signed in. Explains itself if that takes a while. */
export default function Loading({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const [slow, setSlow] = useState(false)
  useTitle('Loading')

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 2500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div role="status" className="flex max-w-md flex-col items-center text-center">
        <Buddy mood={failed ? 'worried' : 'busy'} className="h-32 w-32" />
        {failed ? (
          <>
            <h1 className="mt-6 text-3xl font-extrabold">The server isn’t answering</h1>
            <p className="mt-2 font-semibold text-muted">It didn’t wake up after several tries. Your reviews are safe; try again in a few minutes.</p>
            <Button className="mt-6" onClick={onRetry}>Try again</Button>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-3xl font-extrabold">{slow ? 'Waking the server' : 'Loading'}</h1>
            <div className="shimmer mt-4 h-2.5 w-56 rounded-full" aria-hidden />
            <p className="mt-4 min-h-[4.5rem] font-semibold text-muted">
              {slow && 'It sleeps when nobody is using it, so the first visit can take a minute or two. This page opens by itself.'}
            </p>
          </>
        )}
      </div>
    </main>
  )
}
