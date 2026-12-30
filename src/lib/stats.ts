import { SEVERITIES } from './severity'
import type { Review, Severity } from '../types'

const DAY = 86_400_000

export interface Day extends Record<Severity, number> {
  date: string
  label: string
  reviews: number
}

const startOfDay = (time: number) => {
  const d = new Date(time)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Reviews started in a window of `days` that ended `ago` windows before now. */
export function inWindow(reviews: Review[], days: number, ago = 0, now = Date.now()): Review[] {
  const end = startOfDay(now) + DAY - ago * days * DAY
  const start = end - days * DAY
  return reviews.filter((r) => {
    const t = new Date(r.createdAt).getTime()
    return t >= start && t < end
  })
}

/** One entry per day, oldest first, including days without reviews. */
export function daily(reviews: Review[], days: number, now = Date.now()): Day[] {
  const today = startOfDay(now)
  const result: Day[] = Array.from({ length: days }, (_, i) => {
    // noon, so a clock change can't move a day onto its neighbour
    const date = new Date(today + DAY / 2 - (days - 1 - i) * DAY)
    return {
      date: date.toDateString(),
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      reviews: 0, error: 0, warning: 0, suggestion: 0,
    }
  })
  const byDate = new Map(result.map((d) => [d.date, d]))
  for (const r of reviews) {
    const day = byDate.get(new Date(r.createdAt).toDateString())
    if (!day) continue
    day.reviews += 1
    for (const s of SEVERITIES) day[s] += r.counts[s]
  }
  return result
}

export const findingCount = (r: Review) => r.counts.error + r.counts.warning + r.counts.suggestion

export const sum = (reviews: Review[], pick: (r: Review) => number) => reviews.reduce((n, r) => n + pick(r), 0)

/** Mean seconds from start to finish, or null when nothing finished. */
export function averageSeconds(reviews: Review[]): number | null {
  const times = reviews
    .filter((r) => r.status === 'complete' && r.completedAt)
    .map((r) => (new Date(r.completedAt!).getTime() - new Date(r.createdAt).getTime()) / 1000)
  return times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null
}

/** Findings per repository, most first. */
export function byRepository(reviews: Review[]) {
  const totals = new Map<string, number>()
  for (const r of reviews) totals.set(r.repoFullName, (totals.get(r.repoFullName) ?? 0) + findingCount(r))
  return [...totals].map(([repository, findings]) => ({ repository, findings })).sort((a, b) => b.findings - a.findings)
}

/** A round axis top at or above `max`, always divisible by two so the middle line is a whole number. */
export function niceMax(max: number): number {
  const top = [4, 6, 8, 10, 12, 16, 20, 30, 40, 50, 60, 80, 100].find((n) => n >= max)
  return top ?? Math.ceil(max / 100) * 100
}

export function greeting(now = new Date()): string {
  const hour = now.getHours()
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}
