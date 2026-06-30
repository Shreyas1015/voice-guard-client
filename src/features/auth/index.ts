// src/features/auth/index.ts — barrel for the auth feature.
export { AuthProvider, useAuthContext, type AuthStatus } from '@/features/auth/auth-provider'
export { LoginForm } from '@/features/auth/login-form'
export { RegisterForm } from '@/features/auth/register-form'
export { RequireAuth, RequireAnon } from '@/features/auth/route-guard'
