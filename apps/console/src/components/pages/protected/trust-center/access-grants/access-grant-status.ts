import { AccessGrantAccessGrantScope, AccessGrantAccessGrantStatus, type AccessGrantWhereInput } from '@repo/codegen/src/schema'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type AccessGrantNode } from '@/lib/graphql-hooks/access-grant'
import { isPastDate } from '@/utils/date'

const EXPIRED_STATUS = 'EXPIRED'

export type TAccessGrantDisplayStatus = AccessGrantAccessGrantStatus | typeof EXPIRED_STATUS

export const ACCESS_GRANT_DISPLAY_STATUSES: TAccessGrantDisplayStatus[] = [...Object.values(AccessGrantAccessGrantStatus), EXPIRED_STATUS]

export const accessGrantStatusLabel = ({ status, expiresAt }: AccessGrantNode) => getEnumLabel(status !== AccessGrantAccessGrantStatus.REVOKED && isPastDate(expiresAt) ? EXPIRED_STATUS : status)

const displayStatusWhere = (status: TAccessGrantDisplayStatus, now: string): AccessGrantWhereInput => {
  if (status === AccessGrantAccessGrantStatus.REVOKED) return { status }
  if (status === EXPIRED_STATUS) return { statusNEQ: AccessGrantAccessGrantStatus.REVOKED, expiresAtLTE: now }
  return { status, or: [{ expiresAtIsNil: true }, { expiresAtGT: now }] }
}

export const accessGrantStatusWhere = (statuses: TAccessGrantDisplayStatus[]): AccessGrantWhereInput => {
  const now = new Date().toISOString()
  return { or: statuses.map((status) => displayStatusWhere(status, now)) }
}

export const canApproveGrant = (grant: AccessGrantNode) => grant.status !== AccessGrantAccessGrantStatus.ACTIVE && !isPastDate(grant.expiresAt)

export const canRevokeGrant = (grant: AccessGrantNode) => grant.status !== AccessGrantAccessGrantStatus.REVOKED

export const accessGrantDocumentsLabel = (grant: AccessGrantNode) => {
  const named = grant.trustCenterDocs.edges?.length ?? 0
  if (grant.scope === AccessGrantAccessGrantScope.SELECTED) return `${named} selected`
  return named > 0 ? `Full access + ${named}` : 'Full access'
}
