import type { Severity } from '../types'

export const SEVERITIES: Severity[] = ['error', 'warning', 'suggestion']

export const severityStyle: Record<Severity, { label: string; text: string; mark: string }> = {
  error: { label: 'Error', text: 'text-danger', mark: 'bg-danger' },
  warning: { label: 'Warning', text: 'text-warn', mark: 'bg-warn' },
  suggestion: { label: 'Suggestion', text: 'text-info', mark: 'bg-info' },
}
