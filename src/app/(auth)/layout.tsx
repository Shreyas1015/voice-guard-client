import { type ReactNode } from 'react'
import { RequireAnon } from '@/features/auth'

// Public auth routes: already-authenticated users are bounced into the app. Centred,
// single-column shell for the login/register cards.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAnon>
      <div className="flex min-h-svh items-center justify-center p-4">{children}</div>
    </RequireAnon>
  )
}
