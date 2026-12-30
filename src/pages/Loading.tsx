import { useEffect, useState } from 'react'
import WaitScreen from '../components/WaitScreen'
import { Button } from '../components/ui'
import { PATIENCE_MS } from '../lib/motion'
import { useTitle } from '../lib/useTitle'

/** Shown while the app finds out who is signed in. Explains itself if that takes a while. */
export default function Loading({ signingIn, failed, onRetry }: { signingIn: boolean; failed: boolean; onRetry: () => void }) {
  const title = failed ? 'The server isn’t answering' : signingIn ? 'Signing you in' : 'Loading'
  useTitle(title)

  // counts from when the page was opened, so a slow first load goes straight on to this screen
  const [shown, setShown] = useState(() => signingIn || performance.now() >= PATIENCE_MS)
  useEffect(() => {
    const timer = setTimeout(() => setShown(true), Math.max(0, PATIENCE_MS - performance.now()))
    return () => clearTimeout(timer)
  }, [])
  if (!shown && !failed) return null

  return (
    <WaitScreen
      title={title}
      slow={{ title: 'Waking the server', text: 'It sleeps when nobody is using it, so the first visit can take a minute or two. This page opens by itself.' }}
      problem={failed ? 'It didn’t wake up after several tries. Your reviews are safe; try again in a few minutes.' : undefined}
      action={failed && <Button onClick={onRetry}>Try again</Button>}
    />
  )
}
