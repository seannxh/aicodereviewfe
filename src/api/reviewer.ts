import { http } from './http'
import type { ReviewerState } from '../types'

export async function getReviewer(): Promise<ReviewerState> {
  const { data } = await http.get<ReviewerState>('/api/reviewer')
  return data
}

export async function setReviewer(on: boolean): Promise<ReviewerState> {
  const { data } = await http.put<ReviewerState>('/api/reviewer', { on })
  return data
}

export async function setRepositoryReviewer(repository: string, on: boolean): Promise<ReviewerState> {
  const { data } = await http.put<ReviewerState>('/api/reviewer/repositories', { repository, on })
  return data
}
