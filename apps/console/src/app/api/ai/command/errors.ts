import { APICallError, RetryError } from 'ai'

import { AI_COMMAND_ERRORS } from '@/lib/ai-command/messages'
import { modelArmorOutcome } from '@/lib/model-armor/errors'

const BUSY_STATUSES = new Set<number | undefined>([500, 502, 503, 504])
const CREDENTIAL_STATUSES = new Set<number | undefined>([401, 403])
const CREDENTIAL_REASONS = /API_KEY_INVALID|API key not valid|UNAUTHENTICATED|PERMISSION_DENIED|API key expired/i

const unwrap = (error: unknown): unknown => (RetryError.isInstance(error) ? unwrap(error.lastError) : error)

export const aiCommandErrorMessage = (error: unknown, { timedOut }: { timedOut: boolean }): string => {
  const armor = modelArmorOutcome(error)
  if (armor) return armor.message

  if (timedOut) return AI_COMMAND_ERRORS.timedOut

  const cause = unwrap(error)

  if (!APICallError.isInstance(cause)) {
    console.error('[ai/command] request failed:', cause instanceof Error ? cause.message : cause)
    return AI_COMMAND_ERRORS.unknown
  }

  console.error('[ai/command] provider error:', cause.statusCode, cause.responseBody)
  if (cause.statusCode === 429) return AI_COMMAND_ERRORS.rateLimited
  if (BUSY_STATUSES.has(cause.statusCode)) return AI_COMMAND_ERRORS.busy
  if (CREDENTIAL_STATUSES.has(cause.statusCode) || CREDENTIAL_REASONS.test(cause.responseBody ?? cause.message)) return AI_COMMAND_ERRORS.unavailable

  return AI_COMMAND_ERRORS.unknown
}
