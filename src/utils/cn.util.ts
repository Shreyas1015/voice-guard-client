// src/utils/cn.util.ts
// Tailwind class merger — clsx for conditional classes, tailwind-merge to resolve
// conflicting utilities (later class wins). Standalone (not a re-export of @/lib/utils)
// because the utils layer may not import from @/lib (architecture boundary). The
// shadcn-generated src/lib/utils.ts keeps its own copy for the (lint-ignored) ui/ kit.
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
