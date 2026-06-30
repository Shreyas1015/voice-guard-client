'use client' // Client: holds QueryClientProvider + toaster — client-only React context

// src/components/providers.tsx
// The single client-side provider tree, mounted once in the root layout (which is a
// Server Component and cannot hold this context). Owns the TanStack Query client,
// devtools, and the toast surface.
import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from '@/components/ui/sonner'

// 60s, matching DEFAULT_STALE_TIME in @/lib/constants. Inlined because the components
// layer may not import from @/lib (architecture boundary).
const STALE_TIME = 60 * 1000

export function Providers({ children }: { children: ReactNode }) {
  // One client per app instance, created lazily so it isn't shared across SSR requests.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: STALE_TIME,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster richColors position="top-right" />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
