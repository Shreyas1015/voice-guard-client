import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuthContext } from '@/features/auth/auth-provider'
import { clearTokens } from '@/features/auth/token-store'

function Consumer() {
  const { status, user, login, register, logout } = useAuthContext()
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="user">{user?.name ?? 'none'}</span>
      <button onClick={() => void login('agent@example.com', 'password123')}>do-login</button>
      <button onClick={() => void register('New User', 'new@example.com', 'password123')}>
        do-register
      </button>
      <button onClick={() => void logout()}>do-logout</button>
    </div>
  )
}

function renderProvider() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    </QueryClientProvider>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => clearTokens())

  it('resolves to anonymous on a fresh load (no token)', async () => {
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    expect(screen.getByTestId('user')).toHaveTextContent('none')
  })

  it('authenticates after login and exposes the current user', async () => {
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    await userEvent.click(screen.getByText('do-login'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    expect(screen.getByTestId('user')).toHaveTextContent('Test Agent')
  })

  it('registers then auto-logs-in', async () => {
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
    await userEvent.click(screen.getByText('do-register'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
  })

  it('returns to anonymous after logout', async () => {
    renderProvider()
    await userEvent.click(screen.getByText('do-login'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'))
    await userEvent.click(screen.getByText('do-logout'))
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'))
  })

  it('throws when useAuthContext is used outside the provider', () => {
    function Bare() {
      useAuthContext()
      return null
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Bare />)).toThrow(/within <AuthProvider>/)
    spy.mockRestore()
  })
})
