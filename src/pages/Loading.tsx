import WaitScreen from '../components/WaitScreen'
import { Button } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** Shown while the app finds out who is signed in. Explains itself if that takes a while. */
export default function Loading({ signingIn, failed, onRetry }: { signingIn: boolean; failed: boolean; onRetry: () => void }) {
  const title = failed ? 'The server isn’t answering' : signingIn ? 'Signing you in' : 'Loading'
  useTitle(title)

  return (
    <WaitScreen
      title={title}
      slow={{ title: 'Waking the server', text: 'It sleeps when nobody is using it, so the first visit can take a minute or two. This page opens by itself.' }}
      problem={failed ? 'It didn’t wake up after several tries. Your reviews are safe; try again in a few minutes.' : undefined}
      action={failed && <Button onClick={onRetry}>Try again</Button>}
    />
  )
}
