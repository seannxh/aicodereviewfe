import { getMe } from './auth'
import { ApiError } from './http'
import type { User } from '../types'

const RETRY_MS = 4000
const MAX_TRIES = 15
const SIGNING_IN = 'reviewai-signing-in'

/**
 * Asks who is signed in, and keeps asking while the server wakes up. `null` means nobody is.
 * Returns a function that stops asking.
 */
export function whoIsSignedIn(answer: (user: User | null) => void, giveUp: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  const ask = async (tries: number) => {
    try {
      const user = await getMe()
      if (!stopped) answer(user)
    } catch (e) {
      if (stopped) return
      // only a clear answer from the server means "signed out"; a sleeping server is not one
      const status = e instanceof ApiError ? e.status : undefined
      if (status !== undefined && status < 500) answer(null)
      else if (tries >= MAX_TRIES) giveUp()
      else timer = setTimeout(() => ask(tries + 1), RETRY_MS)
    }
  }
  ask(1)
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/** Remembers, across the trip to GitHub and back, that a sign-in is under way in this tab. */
export const signingIn = {
  start: () => { try { sessionStorage.setItem(SIGNING_IN, '1') } catch { /* storage is blocked */ } },
  end: () => { try { sessionStorage.removeItem(SIGNING_IN) } catch { /* storage is blocked */ } },
  underWay: () => { try { return sessionStorage.getItem(SIGNING_IN) !== null } catch { return false } },
}
