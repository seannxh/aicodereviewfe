export type ReviewStatus = 'pending' | 'processing' | 'complete' | 'failed'
export type Resolution = 'fixed' | 'dismissed'
export type Severity = 'error' | 'warning' | 'suggestion'

/** GET /api/auth/me */
export interface User {
  githubUsername: string
  name: string | null
  avatarUrl: string
}

export interface ReviewComment {
  id: string
  filePath: string
  lineNumber: number | null
  severity: Severity
  comment: string
  suggestion: string | null
  postedToGithub: boolean
  /** null while the finding is open */
  resolution: Resolution | null
}

export interface Review {
  id: string
  repoFullName: string
  prNumber: number
  prTitle: string
  prUrl: string
  /** Commit that was reviewed. */
  headSha: string | null
  /** GitHub login for a review someone started; null when a pull request triggered it. */
  requestedBy: string | null
  status: ReviewStatus
  /** Not reviewed on purpose; `errorMessage` says why. Comes with status "failed". */
  skipped?: boolean
  summary: string | null
  errorMessage: string | null
  createdAt: string
  completedAt: string | null
  /** `resolved` counts findings marked fixed or dismissed. */
  counts: Record<Severity, number> & { resolved?: number }
  /** Only present on the single-review endpoint. */
  comments: ReviewComment[] | null
}

/** Whether the reviewer runs for one repository. */
export interface RepositoryState {
  repository: string
  on: boolean
  canChange: boolean
  offBy: string | null
  offSince: string | null
}

/** GET /api/reviewer */
export interface ReviewerState {
  /** The main switch. While it is off, nothing is reviewed anywhere. */
  on: boolean
  canChange: boolean
  offBy: string | null
  offSince: string | null
  reviewsToday: number
  dailyLimit: number
  repositories: RepositoryState[]
}

/** GET /api/reviewer/rules */
export interface Rules {
  instructions: string
  /** Least serious finding to keep. */
  minSeverity: Severity
}

/** Lines of a file around one finding. */
export interface Snippet {
  firstLine: number
  lines: string[]
}
