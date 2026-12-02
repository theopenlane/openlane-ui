import { MODEL_ARMOR_BLOCKED_MESSAGE, MODEL_ARMOR_UNAVAILABLE_MESSAGE } from '../model-armor/errors'

export const AI_COMMAND_ERRORS = {
  busy: 'The AI service is busy right now. Please try again in a moment.',
  rateLimited: 'Too many AI requests. Please wait a moment and try again.',
  unavailable: 'The AI service is unavailable right now. Please contact support if this keeps happening.',
  timedOut: 'The AI took too long to respond. Please try again, or select less text.',
  interrupted: 'The AI response was cut off before it finished. Please try again.',
  empty: "The AI didn't return a result. Please try again.",
  unchanged: "The AI didn't suggest any changes to this text.",
  notApplied: 'The answer could not be applied to the selected text. Please try again.',
  network: "Couldn't reach the AI service. Check your connection and try again.",
  sessionExpired: 'Your session has expired. Please sign in again.',
  unknown: 'The AI request failed. Please try again.',
} as const

const KNOWN_MESSAGES = new Set<string>([...Object.values(AI_COMMAND_ERRORS), MODEL_ARMOR_BLOCKED_MESSAGE, MODEL_ARMOR_UNAVAILABLE_MESSAGE])

const parseErrorBody = (message: string): string => {
  try {
    const { error } = JSON.parse(message) as { error?: string }
    return error ?? message
  } catch {
    return message
  }
}

export const toAICommandErrorMessage = (error: Error): string => {
  if (error instanceof TypeError) return AI_COMMAND_ERRORS.network

  const message = parseErrorBody(error.message)
  return KNOWN_MESSAGES.has(message) ? message : AI_COMMAND_ERRORS.unknown
}
