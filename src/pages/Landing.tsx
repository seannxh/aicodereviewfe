import { Link } from 'react-router-dom'
import { ButtonLink, Notice } from '../components/ui'
import CodeSheet from '../components/CodeSheet'
import Finding from '../components/Finding'
import PublicHeader from '../components/PublicHeader'
import { demoReviews } from '../lib/demoData'
import { useTitle } from '../lib/useTitle'
import { config } from '../config/env'

const FACTS = [
  { title: 'It starts by itself', text: 'Opening or updating a pull request starts the review. Generated files and drafts are left out.' },
  { title: 'It points at the line', text: 'Each comment sits on the changed line, says what can go wrong and how to fix it.' },
  { title: 'You stay in control', text: 'Turn it off for one repository or all of them. Access follows what GitHub lets you see.' },
]

const sample = demoReviews[0]

export default function Landing() {
  useTitle('Pull request reviews with Claude')
  const loginFailed = new URLSearchParams(window.location.search).get('error') === 'login'

  return (
    <div>
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {loginFailed && <div className="pt-6"><Notice>GitHub sign-in didn’t complete. Please try again.</Notice></div>}

        <section className="grid items-center gap-10 py-14 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:py-20">
          <div>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">A second reviewer on every pull request</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed">
              ReviewAI reads each change with Claude and marks the lines with bugs and security problems, before a teammate has to.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={config.githubLoginUrl} className="h-11 px-5">Sign in with GitHub</ButtonLink>
              <Link to="/demo" className="inline-flex h-11 items-center rounded border border-brand px-5 text-sm font-medium text-brand hover:bg-brand/10">Try the demo</Link>
            </div>
            <p className="mt-4 text-sm text-muted">The demo needs no account. Reviews on your own code are invite-only.</p>
          </div>
          <CodeSheet
            file={sample.file}
            lines={sample.code.map((text, i) => {
              const number = sample.firstLine + i
              const finding = sample.findings.find((f) => f.line === number && f.severity === 'error')
              return { number, text, note: finding && <Finding severity={finding.severity} comment={finding.comment} suggestion={finding.suggestion} /> }
            })}
          />
        </section>

        <section aria-label="How it works" className="grid gap-x-10 gap-y-8 border-t-[3px] border-double border-brand/60 py-12 sm:grid-cols-3">
          {FACTS.map(({ title, text }) => (
            <div key={title}>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed">{text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
