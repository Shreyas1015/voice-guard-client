'use client' // Client: reads auth context + router to gate routes

// src/features/auth/route-guard.tsx
// Two client guards used by the route-group layouts. While the session is resolving they
// render a neutral loading state (never a flash of protected/public content).
import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthContext } from '@/features/auth/auth-provider'
import { REDIRECT_PARAM, ROUTES } from '@/lib/constants'

function LoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="text-muted-foreground flex min-h-svh items-center justify-center text-sm"
    >
      Loading…
    </div>
  )
}

/** Protected routes: send anonymous users to /login, preserving the intended path. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuthContext()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (status === 'anonymous') {
      const next = encodeURIComponent(pathname || ROUTES.home)
      router.replace(`${ROUTES.login}?${REDIRECT_PARAM}=${next}`)
    }
  }, [status, router, pathname])

  if (status !== 'authenticated') return <LoadingScreen />
  return <>{children}</>
}

/** Public auth routes: bounce already-authenticated users into the app. */
export function RequireAnon({ children }: { children: ReactNode }) {
  const { status } = useAuthContext()
  const router = useRouter()

  useEffect(() => {
    if (status === 'authenticated') router.replace(ROUTES.home)
  }, [status, router])

  if (status === 'authenticated') return <LoadingScreen />
  return <>{children}</>
}
