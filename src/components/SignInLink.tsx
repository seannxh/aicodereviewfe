import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { Button, ButtonLink, type Variant } from './ui'
import { WaitOverlay } from './WaitScreen'
import { signingIn, whoIsSignedIn } from '../api/session'
import { config } from '../config/env'
import { leave } from '../lib/leave'

/** Wakes the server first, so nobody is left on a blank page on the way to GitHub. */
function SigningIn({ onCancel }: { onCancel: () => void }) {
  const [round, setRound] = useState(0)
  const [step, setStep] = useState<'waking' | 'leaving' | 'failed'>('waking')

  useEffect(() => whoIsSignedIn(
    (user) => {
      setStep('leaving')
      if (user) return leave('/dashboard')
      signingIn.start()
      leave(config.githubLoginUrl)
    },
    () => setStep('failed'),
  ), [round])

  // Back from GitHub can bring this page back as it was left, with the loader still on
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) onCancel() }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [onCancel])

  const cancel = () => {
    if (step === 'leaving') window.stop()
    signingIn.end()
    onCancel()
  }

  if (step === 'failed') {
    return (
      <WaitOverlay
        title="We couldn’t sign you in"
        problem="The server didn’t wake up after several tries. Try again in a few minutes."
        action={<><Button onClick={() => { setStep('waking'); setRound(round + 1) }}>Try again</Button><Button variant="secondary" onClick={cancel}>Go back</Button></>}
      />
    )
  }
  return (
    <WaitOverlay
      title={step === 'leaving' ? 'Taking you to GitHub' : 'Signing you in'}
      slow={step === 'leaving'
        ? { title: 'Taking you to GitHub', text: 'This is taking longer than usual. You can wait, or cancel and try again.' }
        : { title: 'Waking the server', text: 'It sleeps when nobody is using it, so this can take a minute or two. GitHub opens by itself.' }}
      action={<Button variant="secondary" onClick={cancel}>Cancel</Button>}
    />
  )
}

export default function SignInLink({ variant, className, children }: { variant?: Variant; className?: string; children: ReactNode }) {
  const [active, setActive] = useState(false)

  const onClick = (e: MouseEvent) => {
    // opening it in a new tab still works like any link
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    setActive(true)
  }

  return (
    <>
      <ButtonLink href={config.githubLoginUrl} variant={variant} className={className} onClick={onClick}>{children}</ButtonLink>
      {active && <SigningIn onCancel={() => setActive(false)} />}
    </>
  )
}
