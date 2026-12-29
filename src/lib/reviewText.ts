import { severityStyle } from './severity'
import type { Review, ReviewComment } from '../types'

const SKIPPED = '\n\nNot reviewed: '

/** The API appends files it left out to the summary. Split them off so they can be listed. */
export function splitSummary(summary: string | null) {
  const at = summary?.lastIndexOf(SKIPPED) ?? -1
  if (!summary || at < 0) return { text: summary ?? '', skipped: [] as string[] }
  return {
    text: summary.slice(0, at),
    skipped: summary.slice(at + SKIPPED.length).replace(/\.$/, '').split(/(?<=\)), /),
  }
}

/** The changed line on GitHub, at the commit that was reviewed. */
export function lineUrl(review: Review, comment: ReviewComment): string | null {
  if (!review.prUrl || !review.headSha || !comment.filePath) return null
  const path = comment.filePath.split('/').map(encodeURIComponent).join('/')
  const line = comment.lineNumber == null ? '' : `#L${comment.lineNumber}`
  return `https://github.com/${review.repoFullName}/blob/${review.headSha}/${path}${line}`
}

/** Findings as Markdown, to paste into an issue, a chat or an editor. */
export function toMarkdown(review: Review): string {
  const findings = (review.comments ?? []).map((c) => {
    const where = `${c.filePath || 'General'}${c.lineNumber == null ? '' : `:${c.lineNumber}`}`
    const fix = c.suggestion ? `\n  Fix: ${c.suggestion}` : ''
    return `- [ ] **${severityStyle[c.severity].label}** \`${where}\` ${c.comment}${fix}`
  })
  return [`## ${review.repoFullName} #${review.prNumber}: ${review.prTitle}`, splitSummary(review.summary).text, findings.join('\n')]
    .filter(Boolean).join('\n\n')
}
