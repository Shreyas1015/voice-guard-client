import { type ReactNode } from 'react'
import { RequireAuth } from '@/features/auth'
import { AppShell } from '@/features/shell'

// Protected routes: anonymous users are redirected to /login (intended path preserved).
// Authenticated routes render inside the app shell (top bar + logout).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  )
}
