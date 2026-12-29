export type ReviewStatus = 'pending' | 'processing' | 'complete' | 'failed'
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
  summary: string | null
  errorMessage: string | null
  createdAt: string
  completedAt: string | null
  counts: Record<Severity, number>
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
