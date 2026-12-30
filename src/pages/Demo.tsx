import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PublicHeader from '../components/PublicHeader'
import Walkthrough from '../components/Walkthrough'
import { PageHeader, Segmented } from '../components/ui'
import { demoReviews } from '../lib/demoData'
import { useTitle } from '../lib/useTitle'

/** Public, self-contained walkthrough: no sign-in, no server, no AI calls. */
export default function Demo({ stageMs }: { stageMs?: number }) {
  const [selected, setSelected] = useState(demoReviews[0].id)
  const review = demoReviews.find((r) => r.id === selected) ?? demoReviews[0]
  useTitle('Walkthrough')

  return (
    <div>
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-8">
        <Link to="/demo/dashboard" className="inline-flex items-center gap-1.5 rounded-xl font-extrabold text-brand hover:underline">
          <ArrowLeft className="h-5 w-5" aria-hidden /> Back to the demo
        </Link>
        <PageHeader title="Watch one review run">
          Pick a sample and run it. The comments here were written in advance. On a connected repository, Claude writes them and they land on the pull request.
        </PageHeader>
        <Segmented label="Sample pull requests" value={selected} onChange={setSelected} options={demoReviews.map((r) => ({ value: r.id, label: r.label }))} />
        <Walkthrough key={review.id} review={review} stageMs={stageMs} />
      </main>
    </div>
  )
}
