import { isOneOf, isRecord } from '@/utils/type-guards'
import { type TAccessReviewAccount } from '@/lib/graphql-hooks/directory-account'
import { ACCESS_REVIEW_METADATA_KEY } from '@/components/pages/protected/reviews/common/access-review-target'

export const ACCESS_DECISIONS = ['KEEP', 'REMOVE', 'CHANGE'] as const

export type TAccessDecision = (typeof ACCESS_DECISIONS)[number]

export type TAccessDecisionEntry = { decision: TAccessDecision; notes: string; name?: string; externalID?: string }

export type TAccessDecisions = Record<string, TAccessDecisionEntry>

export type TAccessDecisionEdits = Record<string, TAccessDecisionEntry | null>

export type TAccessDecisionCounts = Record<TAccessDecision, number>

const isAccessDecision = isOneOf(ACCESS_DECISIONS)

const parseEntry = (value: unknown): TAccessDecisionEntry | null => {
  if (!isRecord(value) || typeof value.decision !== 'string' || !isAccessDecision(value.decision)) return null
  return {
    decision: value.decision,
    notes: typeof value.notes === 'string' ? value.notes : '',
    ...(typeof value.name === 'string' ? { name: value.name } : {}),
    ...(typeof value.externalID === 'string' ? { externalID: value.externalID } : {}),
  }
}

export const parseDecisions = (metadata: unknown): TAccessDecisions =>
  isRecord(metadata)
    ? Object.fromEntries(
        Object.entries(metadata).flatMap(([key, value]) => {
          const entry = parseEntry(value)
          return entry ? [[key, entry] as const] : []
        }),
      )
    : {}

const otherMetadata = (metadata: unknown): Record<string, unknown> => (isRecord(metadata) ? Object.fromEntries(Object.entries(metadata).filter(([, value]) => !parseEntry(value))) : {})

export const mergeDecisions = (stored: TAccessDecisions, edits: TAccessDecisionEdits): TAccessDecisions =>
  Object.fromEntries(Object.entries({ ...stored, ...edits }).flatMap(([key, entry]) => (entry ? [[key, entry] as const] : [])))

export const toReviewMetadata = (metadata: unknown, decisions: TAccessDecisions): Record<string, unknown> => ({ ...otherMetadata(metadata), ...decisions })

const accountEmail = (account: Pick<TAccessReviewAccount, 'canonicalEmail'>) => account.canonicalEmail?.trim().toLowerCase() || null

export const buildAccountKeys = (accounts: Pick<TAccessReviewAccount, 'id' | 'canonicalEmail' | 'externalID'>[]): Map<string, string> => {
  const emailCounts = new Map<string, number>()
  accounts.forEach((account) => {
    const email = accountEmail(account)
    if (email) emailCounts.set(email, (emailCounts.get(email) ?? 0) + 1)
  })

  const usedKeys = new Set<string>([ACCESS_REVIEW_METADATA_KEY])

  return new Map(
    accounts.map((account) => {
      const email = accountEmail(account)
      const reference = account.externalID?.trim() || account.id
      const sharedKey = email ? `${email}#${reference}` : reference
      const preferredKey = email && emailCounts.get(email) === 1 ? email : sharedKey
      const key = usedKeys.has(preferredKey) ? `${sharedKey}#${account.id}` : preferredKey
      usedKeys.add(key)
      return [account.id, key]
    }),
  )
}

export const isDecided = (entry: TAccessDecisionEntry | undefined): entry is TAccessDecisionEntry => !!entry && (entry.decision !== 'CHANGE' || !!entry.notes.trim())

export const countDecisions = (entries: TAccessDecisionEntry[]): TAccessDecisionCounts =>
  entries.reduce<TAccessDecisionCounts>(
    (counts, { decision }) => {
      counts[decision] += 1
      return counts
    },
    { KEEP: 0, REMOVE: 0, CHANGE: 0 },
  )
