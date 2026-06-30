// src/lib/env.ts
// The SINGLE validated boundary for environment variables. `process.env` is read here
// and NOWHERE else in the app (ESLint enforces this outside src/lib/). Every consumer
// imports the typed, validated `env` object instead. Invalid config fails fast at import.
import { z } from 'zod'

const envSchema = z.object({
  // Public base URL of the backend API. Must be a valid absolute URL.
  NEXT_PUBLIC_API_URL: z.url(),
})

// NEXT_PUBLIC_* vars are inlined at build time, so they must be referenced statically
// (not via dynamic process.env[key]) for Next to replace them in the client bundle.
const parsed = envSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
})

if (!parsed.success) {
  // Browser context — cannot process.exit; surface the issue loudly and throw.
  console.error('❌ Invalid environment variables:', z.flattenError(parsed.error).fieldErrors)
  throw new Error('Invalid environment variables — see console for details.')
}

export const env = parsed.data
