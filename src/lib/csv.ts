import type { Review } from '../types'

const cell = (value: string | number) => {
  const text = String(value)
  // a leading =, +, - or @ would run as a formula when the file is opened in a spreadsheet
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function reviewsToCsv(reviews: Review[]): string {
  const rows = reviews.map((r) => [
    r.repoFullName, r.prNumber, r.prTitle, r.skipped ? 'skipped' : r.status, r.counts.error, r.counts.warning, r.counts.suggestion, r.counts.resolved ?? 0, r.createdAt, r.prUrl,
  ])
  return [['Repository', 'Pull request', 'Title', 'Status', 'Errors', 'Warnings', 'Suggestions', 'Handled', 'Started', 'Link'], ...rows]
    .map((row) => row.map(cell).join(',')).join('\n')
}

export function download(name: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
