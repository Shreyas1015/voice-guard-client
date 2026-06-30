import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(''),
}))

const login = vi.fn()
vi.mock('@/features/auth/auth-provider', () => ({
  useAuthContext: () => ({
    login,
    status: 'anonymous',
    user: null,
    logout: vi.fn(),
    register: vi.fn(),
  }),
}))

import { LoginForm } from '@/features/auth/login-form'

describe('LoginForm', () => {
  beforeEach(() => {
    replace.mockClear()
    login.mockReset()
  })

  it('shows validation errors and does not submit when empty', async () => {
    render(<LoginForm />)
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('logs in and redirects home on success', async () => {
    login.mockResolvedValue(undefined)
    render(<LoginForm />)
    await userEvent.type(screen.getByLabelText('Email'), 'agent@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(login).toHaveBeenCalledWith('agent@example.com', 'password123'))
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'))
  })

  it('shows a generic error and never leaks the backend reason (anti-enumeration)', async () => {
    // Backend says something specific ("no such user") — the form must NOT surface it.
    login.mockRejectedValue(new Error('no account for that email'))
    render(<LoginForm />)
    await userEvent.type(screen.getByLabelText('Email'), 'agent@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpass')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument()
    expect(screen.queryByText(/no account for that email/i)).not.toBeInTheDocument()
    expect(replace).not.toHaveBeenCalled()
  })
})
