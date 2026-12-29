import { Link, useNavigate } from 'react-router-dom'
import { Button, Sheet } from '../components/ui'
import PublicHeader from '../components/PublicHeader'
import { useTitle } from '../lib/useTitle'

/** The demo's front door. No credentials: one click opens a sample workspace. */
export default function DemoSignIn() {
  const navigate = useNavigate()
  useTitle('Demo')

  return (
    <div>
      <PublicHeader />
      <main className="mx-auto max-w-lg px-4 py-12 sm:py-24">
        <Sheet>
          <div className="pad-row">
            <div className="pad-margin" />
            <div className="space-y-5 px-4 py-8 sm:px-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Look around the demo</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  The full app with sample reviews. It needs no account, and nothing is sent to GitHub or to an AI model.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button onClick={() => navigate('/demo/dashboard')}>Continue as demo user</Button>
                <Link to="/demo/walkthrough" className="text-sm font-medium text-brand underline underline-offset-4">Watch one review run</Link>
              </div>
            </div>
          </div>
        </Sheet>
      </main>
    </div>
  )
}
