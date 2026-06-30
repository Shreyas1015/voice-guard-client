import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}))

const logout = vi.fn()
vi.mock('@/features/auth', () => ({
  useAuthContext: () => ({
    user: { id: '1', name: 'Test Agent', email: 'agent@example.com', status: 'ACTIVE' },
    logout,
    status: 'authenticated',
  }),
}))

import { AppShell } from '@/features/shell/app-shell'

describe('AppShell', () => {
  beforeEach(() => {
    replace.mockClear()
    logout.mockReset()
  })

  it('renders the app name, the user, and the children', () => {
    render(
      <AppShell>
        <p>Protected content</p>
      </AppShell>
    )
    expect(screen.getByText('VoiceGuard')).toBeInTheDocument()
    expect(screen.getByText('Test Agent')).toBeInTheDocument()
    expect(screen.getByText('Protected content')).toBeInTheDocument()
  })

  it('exposes an accessible Logout control that logs out and redirects', async () => {
    logout.mockResolvedValue(undefined)
    render(
      <AppShell>
        <p>x</p>
      </AppShell>
    )
    const button = screen.getByRole('button', { name: /log out/i })
    expect(button).toBeInTheDocument()
    await userEvent.click(button)
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'))
  })
})
