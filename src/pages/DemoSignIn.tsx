import { Link, useNavigate } from 'react-router-dom'
import Buddy from '../components/Buddy'
import Photo from '../components/Photo'
import PublicHeader from '../components/PublicHeader'
import { Button } from '../components/ui'
import { useTitle } from '../lib/useTitle'

/** The demo's front door. No credentials: one click opens a sample workspace. */
export default function DemoSignIn() {
  const navigate = useNavigate()
  useTitle('Demo')

  return (
    <div>
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-20">
        <div className="card pop grid overflow-hidden md:grid-cols-2">
          <div className="flex flex-col items-start justify-center gap-5 p-7 sm:p-10">
            <Buddy mood="happy" className="h-20 w-20" />
            <div>
              <h1 className="text-4xl font-extrabold leading-none tracking-tight">Look around the demo</h1>
              <p className="mt-3 text-base font-semibold text-muted">
                The full app with sample reviews. It needs no account, and nothing is sent to GitHub or to an AI model.
              </p>
            </div>
            <Button onClick={() => navigate('/demo/dashboard')}>Continue as demo user</Button>
            <Link to="/demo/walkthrough" className="font-extrabold text-brand underline underline-offset-4">Watch one review run</Link>
          </div>
          <Photo className="h-56 md:h-auto md:min-h-[28rem]" />
        </div>
      </main>
    </div>
  )
}
