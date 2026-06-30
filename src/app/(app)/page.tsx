// Authenticated landing. The signed-in user is shown in the shell top bar (which renders
// GET /users/me) — this page is the placeholder home that later specs build the dashboard
// onto. Server Component: no hooks, no data fetching here.
export default function HomePage() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Welcome to VoiceGuard</h1>
      <p className="text-muted-foreground">
        Your real-time compliance workspace. Live supervision and reporting arrive in the next
        releases.
      </p>
    </div>
  )
}
