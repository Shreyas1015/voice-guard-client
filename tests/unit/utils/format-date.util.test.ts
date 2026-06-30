import { describe, it, expect } from 'vitest'
import { formatDate, formatDateTime } from '@/utils/format-date.util'

// Fixed instant in UTC. Assertions check for stable substrings rather than the exact
// localized string so the test isn't brittle across runner timezones.
const ISO = '2026-06-30T14:30:00.000Z'

describe('formatDate', () => {
  it('formats an ISO string', () => {
    expect(formatDate(ISO)).toMatch(/2026/)
    expect(formatDate(ISO)).toMatch(/Jun/)
  })

  it('formats a Date instance', () => {
    expect(formatDate(new Date(ISO))).toMatch(/2026/)
  })

  it('returns "" for null/undefined/empty', () => {
    expect(formatDate(null)).toBe('')
    expect(formatDate(undefined)).toBe('')
    expect(formatDate('')).toBe('')
  })

  it('returns "" for an invalid date string', () => {
    expect(formatDate('not-a-date')).toBe('')
  })
})

describe('formatDateTime', () => {
  it('formats an ISO string with time', () => {
    expect(formatDateTime(ISO)).toMatch(/2026/)
    expect(formatDateTime(ISO)).toMatch(/:/)
  })

  it('formats a Date instance', () => {
    expect(formatDateTime(new Date(ISO))).toMatch(/2026/)
  })

  it('returns "" for null and invalid input', () => {
    expect(formatDateTime(null)).toBe('')
    expect(formatDateTime('nope')).toBe('')
  })
})
