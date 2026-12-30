import { useEffect, useState } from 'react'
import { Button } from './ui'
import { WaitOverlay } from './WaitScreen'
import { logout } from '../api/auth'
import { whoIsSignedIn } from '../api/session'
import { leave } from '../lib/leave'
import { beat } from '../lib/motion'

/** Ends the session, and only shows the home page once it really has ended. */
export default function SigningOut({ onStay }: { onStay: () => void }) {
  const [round, setRound] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    const stop = whoIsSignedIn(
      // nobody signed in means the session is already over
      (user) => Promise.all([user && logout(), beat()]).then(
        () => { if (!stopped) leave('/') },
        () => { if (!stopped) setFailed(true) },
      ),
      () => setFailed(true),
    )
    return () => {
      stopped = true
      stop()
    }
  }, [round])

  // Back after signing out must not bring the old page back
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) leave('/') }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  if (failed) {
    return (
      <WaitOverlay
        title="You’re still signed in"
        problem="We couldn’t reach the server to sign you out."
        action={<><Button onClick={() => { setFailed(false); setRound(round + 1) }}>Try again</Button><Button variant="secondary" onClick={onStay}>Stay signed in</Button></>}
      />
    )
  }
  return (
    <WaitOverlay
      title="Signing you out"
      slow={{ title: 'Signing you out', text: 'The server is waking up, so this can take a minute or two.' }}
    />
  )
}
