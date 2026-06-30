import { Suspense } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LoginForm } from '@/features/auth'
import { ROUTES } from '@/lib/constants'

export default function LoginPage() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Access your VoiceGuard compliance workspace.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* LoginForm reads useSearchParams (the post-login redirect) — needs a Suspense boundary. */}
        <Suspense>
          <LoginForm />
        </Suspense>
        <p className="text-muted-foreground text-sm">
          No account?{' '}
          <Link href={ROUTES.register} className="text-foreground underline">
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
