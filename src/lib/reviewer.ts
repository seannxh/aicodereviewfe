import { createContext, useContext } from 'react'
import type { ReviewerState } from '../types'

/** `EVERYTHING` or a repository name: which switch is being changed. */
export const EVERYTHING = '*'

export interface ReviewerContextValue {
  /** null while loading, or when the server doesn't offer the switch */
  state: ReviewerState | null
  loading: boolean
  /** Why the last change didn't go through. */
  error: string
  changing: string | null
  setMain: (on: boolean) => Promise<void>
  setRepository: (repository: string, on: boolean) => Promise<void>
  refresh: () => Promise<void>
}

export const ReviewerContext = createContext<ReviewerContextValue>({
  state: null,
  loading: false,
  error: '',
  changing: null,
  setMain: async () => {},
  setRepository: async () => {},
  refresh: async () => {},
})

export const useReviewer = () => useContext(ReviewerContext)
