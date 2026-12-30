import { useEffect, useState, type ReactNode } from 'react'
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

/** A whole page that says what is happening while someone waits. */
export default function WaitScreen({ title, slow, problem, action }: Props) {
  const [late, setLate] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 2500)
    return () => clearTimeout(timer)
  }, [])

  const explain = late && !problem ? slow : undefined
  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div role="status" className="flex max-w-md flex-col items-center text-center">
        <Buddy mood={problem ? 'worried' : 'busy'} className="h-32 w-32" />
        <h1 className="mt-6 text-3xl font-extrabold">{explain?.title ?? title}</h1>
        {!problem && <div className="shimmer mt-4 h-2.5 w-56 rounded-full" aria-hidden />}
        <p className="mt-4 min-h-[4.5rem] font-semibold text-muted">{problem ?? explain?.text}</p>
        {(late || problem) && action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
      </div>
    </main>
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
