import { test, expect } from '@playwright/test'

// Hermetic auth happy-path. Stubs the backend (no live API needed) so it runs in CI, and
// drives the REAL UI — login form → protected home → logout — proving the wiring
// end-to-end in a browser. The stubbed origin matches NEXT_PUBLIC_API_URL.
const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

const user = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'agent@example.com',
  name: 'Test Agent',
  status: 'ACTIVE',
  is_platform_admin: false,
}
const tokens = {
  access_token: 'access-token-123',
  refresh_token: 'refresh-token-123',
  token_type: 'bearer',
  expires_in: 900,
}
const envelope = (data: unknown) => ({
  ok: true,
  data,
  meta: { request_id: 'e2e', timestamp: '2026-06-30T00:00:00Z' },
})

test('logs in, lands in the app shell, and logs out', async ({ page }) => {
  await page.route(`${API}/api/v1/auth/login`, (route) => route.fulfill({ json: envelope(tokens) }))
  await page.route(`${API}/api/v1/users/me`, (route) => route.fulfill({ json: envelope(user) }))
  await page.route(`${API}/api/v1/auth/logout`, (route) =>
    route.fulfill({ json: envelope({ revoked: true }) })
  )

  await page.goto('/login')
  await page.getByLabel('Email').fill('agent@example.com')
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: /sign in/i }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: /welcome to voiceguard/i })).toBeVisible()
  await expect(page.getByText('Test Agent')).toBeVisible()

  await page.getByRole('button', { name: /log out/i }).click()
  // Logout lands on /login; the RequireAuth guard also preserves the path (?next=%2F).
  await expect(page).toHaveURL(/\/login/)
})

test('redirects an anonymous visit to a protected route to /login', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
})

test('rejects invalid credentials with a generic error', async ({ page }) => {
  await page.route(`${API}/api/v1/auth/login`, (route) =>
    route.fulfill({
      status: 401,
      json: { error: { code: 'invalid_credentials', message: 'nope' } },
    })
  )

  await page.goto('/login')
  await page.getByLabel('Email').fill('agent@example.com')
  await page.getByLabel('Password').fill('wrongpass')
  await page.getByRole('button', { name: /sign in/i }).click()

  // Scope to the text (Next's route announcer also carries role="alert").
  await expect(page.getByText('Invalid email or password')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})
