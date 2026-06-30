// src/utils/format-date.util.ts
// Pure, dependency-free date formatting helpers. 100% tested. Invalid/empty input
// returns '' rather than throwing or rendering "Invalid Date".

function toDate(input: string | Date | null | undefined): Date | null {
  if (!input) return null
  const date = typeof input === 'string' ? new Date(input) : input
  return Number.isNaN(date.getTime()) ? null : date
}

/** Format as e.g. "Jun 30, 2026". */
export function formatDate(input: string | Date | null | undefined): string {
  const date = toDate(input)
  if (!date) return ''
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

/** Format as e.g. "Jun 30, 2026, 2:30 PM". */
export function formatDateTime(input: string | Date | null | undefined): string {
  const date = toDate(input)
  if (!date) return ''
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
