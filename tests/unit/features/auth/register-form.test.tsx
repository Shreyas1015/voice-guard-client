import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const replace = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}))

const registerUser = vi.fn()
vi.mock('@/features/auth/auth-provider', () => ({
  useAuthContext: () => ({
    register: registerUser,
    status: 'anonymous',
    user: null,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

import { RegisterForm } from '@/features/auth/register-form'

describe('RegisterForm', () => {
  beforeEach(() => {
    replace.mockClear()
    registerUser.mockReset()
  })

  it('rejects a short password', async () => {
    render(<RegisterForm />)
    await userEvent.type(screen.getByLabelText('Name'), 'New User')
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'short')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(registerUser).not.toHaveBeenCalled()
  })

  it('registers and redirects home on success', async () => {
    registerUser.mockResolvedValue(undefined)
    render(<RegisterForm />)
    await userEvent.type(screen.getByLabelText('Name'), 'New User')
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() =>
      expect(registerUser).toHaveBeenCalledWith('New User', 'new@example.com', 'password123')
    )
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'))
  })
})
