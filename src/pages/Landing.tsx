import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, CheckCheck, MessageSquareCode, Power, ShieldCheck, Zap } from 'lucide-react'
import Buddy from '../components/Buddy'
import Finding from '../components/Finding'
import Photo from '../components/Photo'
import PublicHeader from '../components/PublicHeader'
import Walkthrough from '../components/Walkthrough'
import SignInLink from '../components/SignInLink'
import { Notice } from '../components/ui'
import { demoReviews } from '../lib/demoData'
import { step } from '../lib/step'
import { useTitle } from '../lib/useTitle'

const FEATURES = [
  { icon: Zap, title: 'It starts by itself', text: 'Opening or updating a pull request starts the review. Generated files and drafts are left out.' },
  { icon: MessageSquareCode, title: 'It points at the line', text: 'Each comment sits on the changed line, says what can go wrong and how to fix it.' },
  { icon: ShieldCheck, title: 'It follows your rules', text: 'Write down what your team cares about, and choose how serious a finding has to be.' },
  { icon: CheckCheck, title: 'Nothing gets lost', text: 'Mark findings fixed or dismissed, and see which pull requests still have open errors.' },
  { icon: BarChart3, title: 'You see the trend', text: 'Findings by day and by repository, with an export for your own reports.' },
  { icon: Power, title: 'Off in one click', text: 'Turn it off for one repository or all of them. Access follows what GitHub lets you see.' },
]

const sample = demoReviews[0]
const demoLink = 'inline-flex h-14 items-center justify-center gap-2 rounded-2xl px-7 text-lg font-extrabold transition active:scale-95'

export default function Landing() {
  useTitle('Pull request reviews with Claude')
  const loginFailed = new URLSearchParams(window.location.search).get('error') === 'login'

  return (
    <div className="overflow-x-clip">
      <PublicHeader />
      <main>
        {loginFailed && <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-8"><Notice action={<SignInLink>Try again</SignInLink>}>The GitHub sign-in was cancelled or didn’t go through. Nothing was changed.</Notice></div>}

        <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-8 lg:grid-cols-2 lg:py-24">
          <div>
            <h1 className="rise text-5xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl xl:text-7xl">One last look before your code ships</h1>
            <p className="rise mt-6 max-w-lg text-xl font-semibold leading-relaxed" style={step(2)}>
              Improve your code with AI help in the right place: the pull request. ReviewAI reads each change with Claude, marks the lines with bugs and security problems, and tells you how to fix them.
            </p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={step(4)}>
              <Link to="/demo" className={`${demoLink} bg-brand text-on-brand hover:bg-brand/90`}>Try the demo <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden /></Link>
              <SignInLink variant="secondary" className="h-14 px-7 text-lg">Sign in with GitHub</SignInLink>
            </div>
            <p className="rise mt-4 font-semibold text-muted" style={step(5)}>The demo needs no account. Reviews on your own code are invite-only.</p>
          </div>
          <div className="pop relative pb-16 sm:pb-20" style={step(3)}>
            <Photo className="aspect-[4/3] rounded-[2rem] shadow-2xl" />
            <Buddy mood="happy" className="absolute -top-10 right-4 h-24 w-24 sm:-right-4 sm:h-32 sm:w-32" />
            <div className="absolute bottom-0 left-3 right-3 max-w-md sm:-left-6 sm:right-auto">
              <Finding severity={sample.findings[0].severity} comment={sample.findings[0].comment} suggestion={sample.findings[0].suggestion} />
            </div>
          </div>
        </section>

        <section className="bg-sun/30 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-8">
            <h2 className="text-center text-4xl font-extrabold tracking-tight sm:text-5xl">Watch it catch a bug</h2>
            <p className="mb-8 mt-3 text-center text-lg font-semibold">A sample pull request with comments written in advance. Press Run review.</p>
            <Walkthrough review={sample} />
          </div>
        </section>

        <section aria-label="What it does" className="mx-auto grid max-w-7xl gap-5 px-4 py-16 sm:grid-cols-2 sm:px-8 sm:py-24 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card lift group p-7">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sun text-[#2a0d13] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"><Icon className="h-7 w-7" strokeWidth={2.5} aria-hidden /></span>
              <h2 className="mt-5 text-2xl font-bold">{title}</h2>
              <p className="mt-1.5 text-base font-semibold leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </section>

        <section className="on-bar bg-bar py-16 text-center text-on-bar">
          <Buddy className="mx-auto h-24 w-24" />
          <h2 className="mt-5 px-4 text-4xl font-extrabold tracking-tight sm:text-5xl">See it on sample code first</h2>
          <Link to="/demo/dashboard" className={`${demoLink} mt-7 bg-sun text-[#2a0d13] hover:brightness-105`}>Open the dashboard <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden /></Link>
          <p className="mt-12 text-sm font-semibold opacity-80">Photo by Christopher Gower on Unsplash</p>
        </section>
      </main>
    </div>
  )
}
