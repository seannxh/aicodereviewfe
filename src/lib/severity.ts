import type { Severity } from '../types'

export const SEVERITIES: Severity[] = ['error', 'warning', 'suggestion']

export const severityStyle: Record<Severity, { label: string; pill: string; mark: string; edge: string }> = {
  error: { label: 'Error', pill: 'bg-danger/10 text-danger', mark: 'bg-mark-error', edge: 'border-l-mark-error' },
  warning: { label: 'Warning', pill: 'bg-warn/10 text-warn', mark: 'bg-mark-warning', edge: 'border-l-mark-warning' },
  suggestion: { label: 'Suggestion', pill: 'bg-info/10 text-info', mark: 'bg-mark-suggestion', edge: 'border-l-mark-suggestion' },
}
