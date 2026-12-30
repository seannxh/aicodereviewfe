import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppShell from './components/AppShell'
import { ButtonLink } from './components/ui'
import Landing from './pages/Landing'
import Overview from './pages/Overview'
import Reviews from './pages/Reviews'
import Rules from './pages/Rules'
import ReviewDetail from './pages/ReviewDetail'
import Repositories from './pages/Repositories'
import Loading from './pages/Loading'
import Message from './pages/Message'
import Demo from './pages/Demo'
import DemoSignIn from './pages/DemoSignIn'
import DemoApp from './pages/DemoApp'
import { getMe } from './api/auth'
import { ApiError, SIGNED_OUT } from './api/http'
import { config } from './config/env'
import type { User } from './types'

const RETRY_MS = 4000
const MAX_TRIES = 15

type Session = { status: 'checking' | 'unreachable' | 'out' | 'expired' } | { status: 'in'; user: User }

function useSession() {
  const [session, setSession] = useState<Session>({ status: 'checking' })
  const [round, setRound] = useState(0)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const check = async (tries: number) => {
      try {
        const user = await getMe()
        if (!stopped) setSession({ status: 'in', user })
      } catch (e) {
        if (stopped) return
        // only a clear answer from the server means "signed out"; a sleeping server is not one
        const status = e instanceof ApiError ? e.status : undefined
        if (status !== undefined && status < 500) setSession({ status: 'out' })
        else if (tries >= MAX_TRIES) setSession({ status: 'unreachable' })
        else timer = setTimeout(() => check(tries + 1), RETRY_MS)
      }
    }
    check(1)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [round])

  useEffect(() => {
    const expire = () => setSession({ status: 'expired' })
    window.addEventListener(SIGNED_OUT, expire)
    return () => window.removeEventListener(SIGNED_OUT, expire)
  }, [])

  const retry = useCallback(() => {
    setSession({ status: 'checking' })
    setRound((r) => r + 1)
  }, [])

  return { session, retry }
}

/** Everything that depends on whether someone is signed in. */
function SignedInRoutes() {
  const { session, retry } = useSession()
  const { pathname } = useLocation()

  if (session.status === 'expired') {
    return (
      <Message title="Your sign-in expired" action={<ButtonLink href={config.githubLoginUrl}>Sign in with GitHub</ButtonLink>}>
        GitHub asks for a new sign-in from time to time. Your reviews and settings are unchanged.
      </Message>
    )
  }

  // show the public home page at once, even while a sleeping server wakes up
  if ((session.status === 'checking' || session.status === 'unreachable') && pathname !== '/') {
    return <Loading failed={session.status === 'unreachable'} onRetry={retry} />
  }

  const signedIn = session.status === 'in'
  return (
    <Routes>
      <Route path="/" element={signedIn ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/install" element={<Navigate to="/repositories" replace />} />
      <Route element={signedIn ? <AppShell user={session.user} /> : <Navigate to="/" replace />}>
        <Route path="/dashboard" element={<Overview />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/reviews/:id" element={<ReviewDetail />} />
        <Route path="/repositories" element={<Repositories />} />
      </Route>
      <Route path="*" element={
        <Message title="Page not found" action={<ButtonLink href="/">Go to the home page</ButtonLink>}>
          Nothing lives at this address. The link may be old or mistyped.
        </Message>
      } />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* the demo needs no server, so it sits outside the sign-in check */}
        <Route path="/demo" element={<DemoSignIn />} />
        <Route path="/demo/walkthrough" element={<Demo />} />
        <Route path="/demo/*" element={<DemoApp />} />
        <Route path="*" element={<SignedInRoutes />} />
      </Routes>
    </BrowserRouter>
  )
}
