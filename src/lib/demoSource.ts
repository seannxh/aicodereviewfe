import { demoReviews, type DemoReview } from './demoData'
import { SEVERITIES } from './severity'
import type { DataSource } from './dataSource'
import type { Review, ReviewComment, ReviewerState, Rules, Severity, Snippet } from '../types'

export const demoUser = {
  githubUsername: 'demo',
  name: 'Demo User',
  avatarUrl: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#f7c948"/><text x="32" y="43" font-size="30" font-weight="800" text-anchor="middle" fill="#4e0b1b" font-family="sans-serif">D</text></svg>')}`,
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

interface Template { file: string; line: number; severity: Severity; comment: string; suggestion: string; code: string[] }

/** Findings the older sample reviews draw from. The flagged line is the middle one. */
const TEMPLATES: Template[] = [
  { file: 'src/PermissionCache.java', line: 18, severity: 'warning', comment: 'Revoked access stays cached until the server restarts.', suggestion: 'Give entries a time to live.',
    code: ['  public Permissions get(String user) {', '    // loaded once per user', '    return cache.computeIfAbsent(user, this::load);', '  }', '}'] },
  { file: 'src/PermissionCache.java', line: 9, severity: 'suggestion', comment: 'HashMap is not safe when two requests write at the same time.', suggestion: 'Use ConcurrentHashMap.',
    code: ['class PermissionCache {', '', '  private final Map<String, Permissions> cache = new HashMap<>();', '', '  private final Loader loader;'] },
  { file: 'src/api/upload.ts', line: 27, severity: 'error', comment: 'The file name comes from the request, so "../" can write outside the upload folder.', suggestion: 'Save under a generated name and keep the original only as text.',
    code: ['export async function upload(req: Request) {', '  const { name, body } = await req.json()', '  await writeFile(`/uploads/${name}`, body)', '  return { ok: true }', '}'] },
  { file: 'src/api/session.ts', line: 41, severity: 'error', comment: 'The token is compared with ==, which leaks its length and prefix through timing.', suggestion: 'Compare with crypto.timingSafeEqual.',
    code: ['  const expected = await tokens.find(user)', '', '  if (token == expected) return user', '', '  throw new Unauthorized()'] },
  { file: 'src/jobs/retry.ts', line: 14, severity: 'warning', comment: 'A job that always fails is retried forever.', suggestion: 'Stop after a few tries and move the job to a failed list.',
    code: ['  try {', '    await job.run()', '  } catch { queue.push(job) }', '', '  await next()'] },
  { file: 'src/components/Total.tsx', line: 8, severity: 'suggestion', comment: 'Money is added as floating point, so totals can be off by a cent.', suggestion: 'Add in cents and format at the end.',
    code: ['export function Total({ items }: Props) {', '', '  const total = items.reduce((sum, i) => sum + i.price, 0)', '', '  return <b>${total.toFixed(2)}</b>'] },
]

const TITLES = [
  'Cache account permissions', 'Rename balance helpers', 'Upload receipts to storage', 'Retry failed payouts', 'Add session tokens',
  'Show cart total in the header', 'Split invoice service', 'Paginate the ledger', 'Add webhook signatures', 'Move email to a queue',
  'Tighten password rules', 'Export statements as PDF', 'Track refunds by order', 'Speed up search', 'Add audit trail', 'Round tax per line',
]
const REPOS = ['acme/payments-api', 'acme/wallet', 'acme/storefront', 'acme/mobile-app']

const fromTemplate = (t: Template, id: string, resolution: ReviewComment['resolution']): ReviewComment =>
  ({ id, filePath: t.file, lineNumber: t.line, severity: t.severity, comment: t.comment, suggestion: t.suggestion, postedToGithub: true, resolution })

const toComments = (sample: DemoReview, prefix: string): ReviewComment[] =>
  sample.findings.map((f, i) => ({
    id: `${prefix}-${sample.id}-${i}`, filePath: sample.file, lineNumber: f.line, severity: f.severity,
    comment: f.comment, suggestion: f.suggestion, postedToGithub: true, resolution: null,
  }))

function countsOf(comments: ReviewComment[]): Review['counts'] {
  const count = (s: Severity) => comments.filter((c) => c.severity === s).length
  return { error: count('error'), warning: count('warning'), suggestion: count('suggestion'), resolved: comments.filter((c) => c.resolution).length }
}

function build(over: Partial<Review> & Pick<Review, 'id' | 'repoFullName' | 'prNumber' | 'prTitle'>): Review {
  const comments = over.comments ?? []
  return {
    prUrl: '', headSha: null, requestedBy: null, status: 'complete', summary: null, errorMessage: null,
    createdAt: hoursAgo(1), completedAt: null, counts: countsOf(comments), ...over, comments,
  }
}

const fromSample = (sample: DemoReview, id: string, hours: number): Review =>
  build({
    id, repoFullName: sample.repo, prNumber: sample.prNumber, prTitle: sample.title,
    summary: sample.summary, comments: toComments(sample, id), createdAt: hoursAgo(hours), completedAt: hoursAgo(hours - 0.013),
  })

/** Two months of made-up reviews, the same on every visit. */
function history(): Review[] {
  return Array.from({ length: 60 }, (_, i) => {
    const hours = 22 + i * 17 + (i % 4) * 5
    const picked = TEMPLATES.filter((_, t) => (i * 5 + t * 7) % 11 < 4)
    const comments = picked.map((t, k) => fromTemplate(t, `old-${i}-${k}`, i < 3 ? null : (i + k) % 5 === 0 ? 'dismissed' : (i + k) % 6 === 1 && i < 12 ? null : 'fixed'))
    const failed = i === 5 || i === 31
    return build({
      id: `demo-${i}`, repoFullName: REPOS[(i * 3 + (i % 5)) % REPOS.length], prNumber: 126 - i * 2, prTitle: TITLES[i % TITLES.length],
      createdAt: hoursAgo(hours), completedAt: hoursAgo(hours - 0.008 - (i % 7) * 0.003),
      ...(failed
        ? { status: 'failed' as const, errorMessage: 'The review was cut off. Try a smaller pull request.' }
        : {
            comments,
            summary: comments.length === 0
              ? 'A small change with no problems found.\n\nNot reviewed: package-lock.json (generated).'
              : 'The change does what it says. The points below are worth a look before it is merged.',
          }),
    })
  })
}

const skipped = (): Review => build({
  id: 'demo-skipped', repoFullName: 'acme/storefront', prNumber: 131, prTitle: 'Bump dependencies [skip review]', status: 'failed', skipped: true,
  errorMessage: 'Its title asks to skip the review.', createdAt: hoursAgo(20), completedAt: hoursAgo(20),
})

const seed = (): Review[] => [fromSample(demoReviews[1], 'demo-transfer', 2), fromSample(demoReviews[0], 'demo-sql', 6), skipped(), ...history()]

function snippetFor(comment: ReviewComment): Snippet | null {
  const template = TEMPLATES.find((t) => t.file === comment.filePath && t.line === comment.lineNumber)
  if (template) return { firstLine: template.line - 2, lines: template.code }
  const sample = demoReviews.find((s) => s.file === comment.filePath)
  if (!sample || comment.lineNumber == null) return null
  const at = comment.lineNumber - sample.firstLine
  const from = Math.max(0, at - 2)
  return { firstLine: sample.firstLine + from, lines: sample.code.slice(from, at + 3).map((l) => l.replace(/^[+ ] /, '')) }
}

/** A self-contained, in-memory workspace. New reviews "run" for a few seconds, then show a sample result. */
export function createDemoSource(runMs = 4000): DataSource {
  const reviews = seed()
  const finishesAt = new Map<string, { at: number; result: Review }>()
  const off = new Set<string>()
  let main = true
  let started = 0
  let rules: Rules = { instructions: 'We handle payments. Look hardest at money, races and access checks.', minSeverity: 'suggestion' }

  const settle = () => {
    for (const [id, job] of finishesAt) {
      if (Date.now() >= job.at) {
        reviews[reviews.findIndex((r) => r.id === id)] = job.result
        finishesAt.delete(id)
      }
    }
  }

  const find = (id: string) => {
    settle()
    const review = reviews.find((r) => r.id === id)
    if (!review) throw new Error('Review not found')
    return review
  }

  const reviewer = (): ReviewerState => {
    const paused = { offBy: demoUser.githubUsername, offSince: new Date().toISOString() }
    const running = { offBy: null, offSince: null }
    return {
      on: main, canChange: true, ...(main ? running : paused), reviewsToday: 4, dailyLimit: 20,
      repositories: [...new Set(reviews.map((r) => r.repoFullName))].sort().map((repository) => ({
        repository, on: !off.has(repository), canChange: true, ...(off.has(repository) ? paused : running),
      })),
    }
  }

  return {
    base: '/demo',
    example: { repository: 'acme/wallet', prNumber: '160' },
    getReviews: async () => {
      settle()
      return [...reviews]
    },
    getReview: async (id) => find(id),
    getCode: async (id) => Object.fromEntries(
      (find(id).comments ?? []).flatMap((c) => {
        const snippet = snippetFor(c)
        return snippet ? [[c.id, snippet]] : []
      }),
    ),
    resolveFinding: async (id, commentId, resolution) => {
      const review = find(id)
      const comments = (review.comments ?? []).map((c) => (c.id === commentId ? { ...c, resolution: resolution === 'open' ? null : resolution } : c))
      const next = { ...review, comments, counts: countsOf(comments) }
      reviews[reviews.indexOf(review)] = next
      return next
    },
    getRules: async () => rules,
    saveRules: async (next) => {
      rules = next
      return rules
    },
    getReviewer: async () => reviewer(),
    setReviewer: async (on) => {
      main = on
      return reviewer()
    },
    setRepositoryReviewer: async (repository, on) => {
      if (on) off.delete(repository)
      else off.add(repository)
      return reviewer()
    },
    createReview: async (repository, prNumber) => {
      if (!main || off.has(repository)) throw new Error('The reviewer is turned off. Turn it on to start a review.')
      const id = `demo-new-${started++}`
      const known = reviews.find((r) => r.repoFullName === repository && r.prNumber === prNumber)
      const sample = demoReviews[reviews.length % demoReviews.length]
      const keep = SEVERITIES.slice(0, SEVERITIES.indexOf(rules.minSeverity) + 1)
      const identity = {
        id, repoFullName: repository, prNumber, prTitle: known?.prTitle ?? sample.title, createdAt: hoursAgo(0), requestedBy: demoUser.githubUsername,
      }
      const pending = build({ ...identity, status: 'processing' })
      // like the real one: the review takes the place of the skipped entry
      if (known?.skipped) reviews.splice(reviews.indexOf(known), 1)
      reviews.unshift(pending)
      finishesAt.set(id, {
        at: Date.now() + runMs,
        result: build({
          ...identity, summary: `Sample result. ${sample.summary}`, completedAt: new Date(Date.now() + runMs).toISOString(),
          comments: toComments(sample, id).filter((c) => keep.includes(c.severity)),
        }),
      })
      return pending
    },
  }
}
