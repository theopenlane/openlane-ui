import { z } from 'zod'
import { safeSessionStorage } from '@/lib/storage/safe-local-storage'
import { isFreshStartedAt } from '@/lib/auth/utils/sso-intent'
import { isSafeOAuthRedirect } from '@/lib/oauth/redirect'

const PENDING_REDIRECT_STORAGE_KEY = 'oauth_pending_redirect'
const PENDING_REDIRECT_TTL_MS = 5 * 60 * 1000 // 5min

const pendingRedirectSchema = z.object({
  redirectURL: z.string(),
  clientName: z.string(),
  startedAt: z.number(),
})

export type TPendingOAuthRedirect = z.infer<typeof pendingRedirectSchema>

export const savePendingOAuthRedirect = (redirectURL: string, clientName: string): boolean =>
  safeSessionStorage.setItem(PENDING_REDIRECT_STORAGE_KEY, JSON.stringify({ redirectURL, clientName, startedAt: Date.now() }))

export const clearPendingOAuthRedirect = () => safeSessionStorage.removeItem(PENDING_REDIRECT_STORAGE_KEY)

const parsePendingRedirect = (raw: string | null): TPendingOAuthRedirect | null => {
  if (!raw) return null

  try {
    const parsed = pendingRedirectSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export const readPendingOAuthRedirect = (): TPendingOAuthRedirect | null => {
  const pending = parsePendingRedirect(safeSessionStorage.getItem(PENDING_REDIRECT_STORAGE_KEY))
  return pending && isSafeOAuthRedirect(pending.redirectURL) && isFreshStartedAt(pending.startedAt, PENDING_REDIRECT_TTL_MS) ? pending : null
}
