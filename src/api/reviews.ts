import { http } from './http'
import type { Resolution, Review, Snippet } from '../types'

export async function getReviews(): Promise<Review[]> {
  const { data } = await http.get<Review[]>('/api/reviews')
  return data
}

export async function getReview(id: string): Promise<Review> {
  const { data } = await http.get<Review>(`/api/reviews/${encodeURIComponent(id)}`)
  return data
}

export async function createReview(repository: string, prNumber: number): Promise<Review> {
  const { data } = await http.post<Review>('/api/reviews', { repository, prNumber })
  return data
}

/** Code around each finding, by comment id. */
export async function getCode(id: string): Promise<Record<string, Snippet>> {
  const { data } = await http.get<Record<string, Snippet>>(`/api/reviews/${encodeURIComponent(id)}/code`)
  return data
}

export async function resolveFinding(id: string, commentId: string, resolution: Resolution | 'open'): Promise<Review> {
  const { data } = await http.put<Review>(`/api/reviews/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}`, { resolution })
  return data
}
