import { createContext, useContext } from 'react'
import * as api from '../api/reviews'
import * as reviewerApi from '../api/reviewer'
import type { Resolution, Review, ReviewerState, Rules, Snippet } from '../types'

/** Where the app screens get their data: the real API, or in-memory samples in the demo. */
export interface DataSource {
  /** Path prefix for in-app links ("" or "/demo"). */
  base: string
  /** Pre-filled values for the new review form (demo only). */
  example?: { repository: string; prNumber: string }
  getReviews: () => Promise<Review[]>
  getReview: (id: string) => Promise<Review>
  createReview: (repository: string, prNumber: number) => Promise<Review>
  getCode: (id: string) => Promise<Record<string, Snippet>>
  resolveFinding: (id: string, commentId: string, resolution: Resolution | 'open') => Promise<Review>
  getRules: () => Promise<Rules>
  saveRules: (rules: Rules) => Promise<Rules>
  getReviewer: () => Promise<ReviewerState>
  setReviewer: (on: boolean) => Promise<ReviewerState>
  setRepositoryReviewer: (repository: string, on: boolean) => Promise<ReviewerState>
}

const live: DataSource = {
  base: '',
  getReviews: () => api.getReviews(),
  getReview: (id) => api.getReview(id),
  createReview: (repository, prNumber) => api.createReview(repository, prNumber),
  getCode: (id) => api.getCode(id),
  resolveFinding: (id, commentId, resolution) => api.resolveFinding(id, commentId, resolution),
  getRules: () => reviewerApi.getRules(),
  saveRules: (rules) => reviewerApi.saveRules(rules),
  getReviewer: () => reviewerApi.getReviewer(),
  setReviewer: (on) => reviewerApi.setReviewer(on),
  setRepositoryReviewer: (repository, on) => reviewerApi.setRepositoryReviewer(repository, on),
}

export const DataSourceContext = createContext<DataSource>(live)

export const useDataSource = () => useContext(DataSourceContext)
