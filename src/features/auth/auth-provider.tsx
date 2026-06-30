'use client' // Client: holds the auth session (React state + effects, query/mutation hooks)

// src/features/auth/auth-provider.tsx
// The session context. Lives in the FEATURE layer (not components) because it imports the
// api-client refresh seam + hooks, which the components layer may not. Nests INSIDE
// <Providers> (QueryClient) and wraps both route groups.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { registerAuthRefresh } from '@/lib/api-client'
import { useLogin } from '@/hooks/use-login'
import { useRegister } from '@/hooks/use-register'
import { useLogout } from '@/hooks/use-logout'
import { authKeys, useCurrentUser } from '@/hooks/use-current-user'
import { refreshSession } from '@/hooks/use-refresh-session'
import { clearTokens, getRefreshToken, setTokens } from '@/features/auth/token-store'
import type { CurrentUser } from '@/types/domain.types'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

interface AuthContextValue {
  status: AuthStatus
  user: CurrentUser | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within <AuthProvider>')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const loginMutation = useLogin()
  const registerMutation = useRegister()
  const logoutMutation = useLogout()

  const [hasToken, setHasToken] = useState(false)
  const [booting, setBooting] = useState(true)

  // Only fetch /users/me once a token is present (an anonymous app must not fire a
  // guaranteed-401 request on mount).
  const userQuery = useCurrentUser(hasToken)

  const dropSession = useCallback(() => {
    clearTokens()
    setHasToken(false)
  }, [])

  // Register the api-client 401 refresh seam (DI — lib never imports features).
  useEffect(() => {
    registerAuthRefresh(async () => {
      const rt = getRefreshToken()
      if (!rt) return false
      try {
        setTokens(await refreshSession(rt))
        return true
      } catch {
        dropSession()
        return false
      }
    })
    return () => registerAuthRefresh(null)
  }, [dropSession])

  // Boot: try one refresh before deciding the user is anonymous. On a fresh load there is
  // no in-memory refresh token (v1) → anonymous; once the httpOnly cookie ships, the
  // cookie restores the session here with no code change.
  useEffect(() => {
    let active = true
    async function boot() {
      const rt = getRefreshToken()
      if (rt) {
        try {
          setTokens(await refreshSession(rt))
          if (active) setHasToken(true)
        } catch {
          clearTokens()
        }
      }
      if (active) setBooting(false)
    }
    void boot()
    return () => {
      active = false
    }
  }, [])

  // A failed or disabled-user /users/me means there is no valid session. `status` already
  // derives to 'anonymous' in these cases (below), so this only purges the dead tokens
  // from memory — no setState in the effect (the 401 path already clears via the seam).
  const userIsDisabled = userQuery.isSuccess && userQuery.data.status !== 'ACTIVE'
  useEffect(() => {
    if (hasToken && (userQuery.isError || userIsDisabled)) clearTokens()
  }, [hasToken, userQuery.isError, userIsDisabled])

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await loginMutation.mutateAsync({ email, password })
      setTokens(tokens)
      setHasToken(true)
      await queryClient.invalidateQueries({ queryKey: authKeys.currentUser() })
    },
    [loginMutation, queryClient]
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      // Register does not authenticate — follow it with a login to obtain a session.
      await registerMutation.mutateAsync({ name, email, password })
      await login(email, password)
    },
    [registerMutation, login]
  )

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync({ refresh_token: getRefreshToken() })
    } catch {
      // Best-effort revocation — the local session is cleared regardless.
    }
    dropSession()
    queryClient.clear()
  }, [logoutMutation, queryClient, dropSession])

  const status: AuthStatus =
    booting || (hasToken && userQuery.isPending)
      ? 'loading'
      : hasToken && userQuery.isSuccess && !userIsDisabled
        ? 'authenticated'
        : 'anonymous'

  const value: AuthContextValue = {
    status,
    user: status === 'authenticated' ? (userQuery.data ?? null) : null,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
