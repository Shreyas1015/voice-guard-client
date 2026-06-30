import { describe, it, expect } from 'vitest'
import { parseError } from '@/utils/parse-error.util'

describe('parseError', () => {
  it('reads the message from an Error', () => {
    expect(parseError(new Error('boom'))).toBe('boom')
  })

  it('returns a string error as-is', () => {
    expect(parseError('plain string')).toBe('plain string')
  })

  it('reads a string `message` property from a plain object', () => {
    expect(parseError({ message: 'object message' })).toBe('object message')
  })

  it('falls back when `message` is present but not a string', () => {
    expect(parseError({ message: 42 })).toBe('Something went wrong')
  })

  it('uses the provided fallback for unrecognised values', () => {
    expect(parseError(null, 'custom fallback')).toBe('custom fallback')
    expect(parseError(undefined, 'custom fallback')).toBe('custom fallback')
  })
})
