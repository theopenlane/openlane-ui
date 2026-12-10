import { type OrgMembershipsByIdsQuery } from '@repo/codegen/src/schema'

// Must match the backend SupportAccessConfig.SubjectID (theopenlane/core), the stable subject id
// used for created_by/updated_by attribution during Openlane support impersonation sessions
export const SUPPORT_SUBJECT_ID = process.env.NEXT_PUBLIC_SUPPORT_SUBJECT_ID || '01JSPPRT000000000000000000'
export const SUPPORT_DISPLAY_NAME = 'Openlane Support'
export const INTEGRATION_SUBJECT_ID = process.env.NEXT_PUBLIC_INTEGRATION_SUBJECT_ID || '01JNTGACTR0000000000000000'
export const INTEGRATION_DISPLAY_NAME = 'Openlane Integrations'
export const DELETED_USER_LABEL = 'Deleted user'

export const UNKNOWN_AUTHOR_ID = 'unknown'
export const UNKNOWN_AUTHOR_LABEL = 'Unknown'
export const EMPTY_DISPLAY_NAME = '-'
export const RESOLVING_AUTHOR_LABEL = '…'
export const UNAVAILABLE_AUTHOR_LABEL = 'Unavailable'

type OrgMemberEdge = NonNullable<NonNullable<OrgMembershipsByIdsQuery['orgMemberships']['edges']>[number]>
export type AuthorUser = NonNullable<OrgMemberEdge['node']>['user'] & { isDeleted?: boolean }

export type AuthorToken = { id: string; name: string }

export type AuthorLookupStatus = 'ready' | 'resolving' | 'error'

export type AuthorMaps = {
  userMap?: Record<string, AuthorUser>
  tokenMap?: Record<string, AuthorToken>
  status?: AuthorLookupStatus
}

export type ResolvedAuthor =
  | { kind: 'user'; displayName: string; user: AuthorUser }
  | { kind: 'removed'; displayName: string }
  | { kind: 'support'; displayName: string }
  | { kind: 'integration'; displayName: string }
  | { kind: 'token'; displayName: string; token: AuthorToken }
  | { kind: 'unknown'; displayName: string }
  | { kind: 'deleted'; displayName: string }
  | { kind: 'unresolved'; displayName: string }

export function resolveAuthor(id: string | null | undefined, { userMap, tokenMap, status = 'ready' }: AuthorMaps = {}): ResolvedAuthor {
  if (!id) return { kind: 'deleted', displayName: DELETED_USER_LABEL }
  if (id === UNKNOWN_AUTHOR_ID) return { kind: 'unknown', displayName: UNKNOWN_AUTHOR_LABEL }
  const user = userMap?.[id]
  if (user) return { kind: 'user', displayName: user.displayName || EMPTY_DISPLAY_NAME, user }
  if (id === SUPPORT_SUBJECT_ID) return { kind: 'support', displayName: SUPPORT_DISPLAY_NAME }
  if (id === INTEGRATION_SUBJECT_ID) return { kind: 'integration', displayName: INTEGRATION_DISPLAY_NAME }
  const token = tokenMap?.[id]
  if (token) return { kind: 'token', displayName: token.name, token }
  if (status === 'resolving') return { kind: 'unresolved', displayName: RESOLVING_AUTHOR_LABEL }
  if (status === 'error') return { kind: 'unresolved', displayName: UNAVAILABLE_AUTHOR_LABEL }
  return { kind: 'deleted', displayName: DELETED_USER_LABEL }
}

export const resolveAuthorName = (id: string | null | undefined, maps: AuthorMaps = {}): string => resolveAuthor(id, maps).displayName
