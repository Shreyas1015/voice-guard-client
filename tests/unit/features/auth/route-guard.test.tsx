import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/dashboard',
}))

const ctx = vi.hoisted(() => ({ status: 'anonymous' as string }))
vi.mock('@/features/auth/auth-provider', () => ({
  useAuthContext: () => ({ status: ctx.status }),
}))

import { RequireAuth, RequireAnon } from '@/features/auth/route-guard'

describe('RequireAuth', () => {
  beforeEach(() => replace.mockClear())

  it('redirects anonymous users to /login, preserving the intended path', async () => {
    ctx.status = 'anonymous'
    render(
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>
    )
    expect(screen.queryByText('secret')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(`/login?next=${encodeURIComponent('/dashboard')}`)
    )
  })

  it('renders children once authenticated', () => {
    ctx.status = 'authenticated'
    render(
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>
    )
    expect(screen.getByText('secret')).toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })

  it('shows a loading state while the session resolves', () => {
    ctx.status = 'loading'
    render(
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>
    )
    expect(screen.queryByText('secret')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

describe('RequireAnon', () => {
  beforeEach(() => replace.mockClear())

  it('bounces authenticated users home', async () => {
    ctx.status = 'authenticated'
    render(
      <RequireAnon>
        <p>login</p>
      </RequireAnon>
    )
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'))
  })

  it('renders children when anonymous', () => {
    ctx.status = 'anonymous'
    render(
      <RequireAnon>
        <p>login</p>
      </RequireAnon>
    )
    expect(screen.getByText('login')).toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })
})
