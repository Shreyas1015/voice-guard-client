'use client' // Client: reads auth context for the current user + logout action

// src/features/shell/app-shell.tsx
// The authenticated chrome: a top bar with the app name, the signed-in user, and Logout.
// Rich role-based navigation is SPEC-002 — this is intentionally minimal.
import { type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useAuthContext } from '@/features/auth'
import { APP_NAME, ROUTES } from '@/lib/constants'

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuthContext()
  const router = useRouter()

  async function handleLogout() {
    await logout()
    router.replace(ROUTES.login)
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold">{APP_NAME}</span>
        <div className="flex items-center gap-3">
          {user && <span className="text-muted-foreground text-sm">{user.name}</span>}
          <Button variant="outline" size="sm" onClick={handleLogout} aria-label="Log out">
            Log out
          </Button>
        </div>
      </header>
      <main className="flex-1 p-4">{children}</main>
    </div>
  )
}
