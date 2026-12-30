import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Buddy from './Buddy'

interface Props {
  title: string
  /** What to say once it has taken more than a moment. */
  slow?: { title: string; text: string }
  /** Why it stopped. Ends the animation. */
  problem?: string
  /** Buttons, for when it is slow or has stopped. */
  action?: ReactNode
}

const SLOW = 'This is taking longer than usual. The server may be waking up, which can take a minute or two.'

/** Shorter waits than this show nothing, so a quick click doesn't flash. */
const PATIENCE_MS = 400
/** Once shown, long enough to read. */
const SHOW_MS = 700

function Waiting({ title, slow, problem, action }: Props) {
  const [late, setLate] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 2500)
    return () => clearTimeout(timer)
  }, [])

  const explain = late && !problem ? slow : undefined
  return (
    <div role="status" className="flex max-w-md flex-col items-center text-center">
      <Buddy mood={problem ? 'worried' : 'busy'} className="h-32 w-32" />
      <h1 className="mt-6 text-3xl font-extrabold">{explain?.title ?? title}</h1>
      {!problem && <div className="shimmer mt-4 h-2.5 w-56 rounded-full" aria-hidden />}
      <p className="mt-4 min-h-[4.5rem] font-semibold text-muted">{problem ?? explain?.text}</p>
      {(late || problem) && action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

/** A whole page that says what is happening while someone waits. */
export default function WaitScreen(props: Props) {
  return <main className="grid min-h-screen place-items-center px-6 py-16"><Waiting {...props} /></main>
}

/** The same inside a page that is still loading. The navigation around it keeps working. */
export function PageWait({ title }: { title: string }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), PATIENCE_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="grid min-h-[24rem] place-items-center px-6 py-10" aria-busy>
      {shown && <Waiting title={title} slow={{ title, text: SLOW }} />}
    </div>
  )
}

/** The same screen on top of the current page, which can't be used meanwhile. */
export function WaitOverlay(props: Props) {
  useEffect(() => {
    const page = document.getElementById('root')
    if (!page) return
    page.inert = true
    return () => { page.inert = false }
  }, [])

  return createPortal(<div className="fixed inset-0 z-50 overflow-y-auto bg-bg"><WaitScreen {...props} /></div>, document.body)
}

/** Covers the page while `on`, if that takes long enough to notice. What is on the page stays as it was. */
export function WaitWhile({ on, title }: { on: boolean; title: string }) {
  const [shown, setShown] = useState(false)
  const since = useRef(0)
  const opener = useRef<Element | null>(null)

  useEffect(() => {
    if (on) opener.current = document.activeElement
    const wait = on ? PATIENCE_MS : Math.max(0, since.current + SHOW_MS - Date.now())
    const timer = setTimeout(() => {
      if (on) since.current = Date.now()
      setShown(on)
    }, wait)
    return () => clearTimeout(timer)
  }, [on])

  // a disabled or covered button loses the keyboard focus, so hand it back
  useEffect(() => {
    if (on || shown || !(opener.current instanceof HTMLElement)) return
    if (document.activeElement === document.body) opener.current.focus({ preventScroll: true })
    opener.current = null
  }, [on, shown])

  return shown && <WaitOverlay title={title} slow={{ title, text: SLOW }} />
}
