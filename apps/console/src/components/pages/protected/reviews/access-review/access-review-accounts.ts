import { DirectoryAccountDirectoryAccountMfaState, DirectoryAccountDirectoryAccountStatus, DirectoryAccountDirectoryAccountType, IdentityHolderUserStatus } from '@repo/codegen/src/schema'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type TAccessReviewAccount } from '@/lib/graphql-hooks/directory-account'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { formatDate, isPastDate } from '@/utils/date'
import { getObjectDisplayName } from '@/utils/object-display-name'
import { pluralize, pluralizeWithCount, toKebabCase } from '@/utils/strings'
import { compareNatural } from '@/lib/sort'
import { toCsvText, type TExportColumn } from '@/utils/exportToCSV'
import { format } from 'date-fns'
import { buildAccountKeys, isDecided, type TAccessDecisionCounts, type TAccessDecisionEntry, type TAccessDecisions } from './access-review-decisions'

type TPersonnel = NonNullable<TAccessReviewAccount['identityHolder']>

export type TAccessReviewRow = {
  id: string
  key: string
  name: string
  email: string | null
  account: TAccessReviewAccount
  personnel: TPersonnel | null
  groups: string[]
  groupTotal: number
  flags: string[]
  decision?: TAccessDecisionEntry
}

const DEPARTED_STATUSES: ReadonlySet<string> = new Set([IdentityHolderUserStatus.INACTIVE, IdentityHolderUserStatus.DEACTIVATED, IdentityHolderUserStatus.SUSPENDED])

const confirmedPersonnel = ({ identityHolder }: TAccessReviewAccount): TPersonnel | null => (identityHolder && identityHolder.status !== IdentityHolderUserStatus.UNKNOWN ? identityHolder : null)

const personnelFlag = (personnel: TPersonnel | null, accountType: TAccessReviewAccount['accountType']): string | null => {
  if (personnel) {
    if (personnel.endDate && isPastDate(personnel.endDate)) return `Left the company ${formatDate(personnel.endDate)}`
    return DEPARTED_STATUSES.has(personnel.status) ? `Personnel record is ${getEnumLabel(personnel.status).toLowerCase()}` : null
  }

  switch (accountType) {
    case DirectoryAccountDirectoryAccountType.SERVICE:
      return 'Service account with no owner'
    case DirectoryAccountDirectoryAccountType.GUEST:
      return 'Guest account, not in your directory'
    case DirectoryAccountDirectoryAccountType.SHARED:
      return 'Shared login'
    default:
      return 'Not confirmed in personnel'
  }
}

const accountFlags = (account: TAccessReviewAccount, personnel: TPersonnel | null, withPersonnel: boolean): string[] =>
  [
    withPersonnel && personnel ? personnelFlag(personnel, account.accountType) : null,
    account.mfaState === DirectoryAccountDirectoryAccountMfaState.DISABLED ? 'MFA is disabled' : null,
    account.status !== DirectoryAccountDirectoryAccountStatus.ACTIVE ? `Account is ${getEnumLabel(account.status).toLowerCase()}` : null,
    withPersonnel && !personnel ? personnelFlag(personnel, account.accountType) : null,
  ].filter((flag): flag is string => !!flag)

const flagRank = ({ flags, personnel, account }: Pick<TAccessReviewRow, 'flags' | 'personnel' | 'account'>) => {
  if (flags.length === 0) return 2
  return personnel || flags.length > 1 || account.accountType !== DirectoryAccountDirectoryAccountType.USER ? 0 : 1
}

const accountName = (account: TAccessReviewAccount): string =>
  account.displayName?.trim() || [account.givenName, account.familyName].filter(Boolean).join(' ').trim() || account.canonicalEmail?.trim() || account.externalID

export const buildAccessReviewRows = (accounts: TAccessReviewAccount[], withPersonnel: boolean): TAccessReviewRow[] => {
  const keys = buildAccountKeys(accounts)
  const rows = accounts.map((account) => {
    const personnel = confirmedPersonnel(account)
    return {
      id: account.id,
      key: keys.get(account.id) ?? account.id,
      name: accountName(account),
      email: account.canonicalEmail?.trim() || null,
      account,
      groups: getNodes(account.memberships).map(({ directoryGroup }) => getObjectDisplayName(directoryGroup)),
      groupTotal: account.memberships.totalCount,
      flags: accountFlags(account, personnel, withPersonnel),
      personnel,
    }
  })

  return rows.sort((a, b) => flagRank(a) - flagRank(b) || compareNatural(a.name, b.name))
}

export const withDecisions = (rows: TAccessReviewRow[], decisions: TAccessDecisions): TAccessReviewRow[] =>
  rows.map((row) => {
    const entry = decisions[row.key]
    const isForAnotherAccount = !!entry?.externalID && entry.externalID !== row.account.externalID
    return { ...row, decision: isForAnotherAccount ? undefined : entry }
  })

export const isActiveAccount = ({ account }: Pick<TAccessReviewRow, 'account'>) => account.identityHolder?.isActive === true

export const scopeIncludesInactive = (includeInactive: boolean, withPersonnel: boolean) => includeInactive || !withPersonnel

export const rowsInScope = (rows: TAccessReviewRow[], includeInactive: boolean) => (includeInactive ? rows : rows.filter(isActiveAccount))

export const countDecided = (rows: TAccessReviewRow[]) => rows.filter(({ decision }) => isDecided(decision)).length

export const defaultAccessReviewTitle = (directoryName: string, now: Date) => `Q${Math.floor(now.getMonth() / 3) + 1} ${directoryName} Access Review`

export const defaultAccessReviewSummary = (directoryName: string, total: number, counts: TAccessDecisionCounts) =>
  `Reviewed ${total} ${directoryName} ${pluralize(total, 'account')}: ${counts.KEEP} kept, ${counts.REMOVE} to remove, ${counts.CHANGE} to change.`

const withEmail = (name: string, email: string | null) => (email && email !== name ? `${name} (${email})` : name)

export type TFollowUpItem = { id: string; text: string }

export const followUpItems = (rows: TAccessReviewRow[]): TFollowUpItem[] =>
  rows.flatMap(({ id, name, email, decision }) => {
    if (!decision || decision.decision === 'KEEP') return []
    const action = decision.decision === 'REMOVE' ? 'Remove' : 'Change'
    const notes = decision.notes.trim()
    return [{ id, text: `${action} ${withEmail(name, email)}${notes ? `: ${notes}` : ''}` }]
  })

export const followUpTitle = (directoryName: string, itemCount: number) => `Apply access changes in ${directoryName} (${pluralizeWithCount(itemCount, 'account')})`

export const formatGroups = ({ groups, groupTotal }: Pick<TAccessReviewRow, 'groups' | 'groupTotal'>) =>
  groupTotal > groups.length ? `${groups.join(', ')} (+${groupTotal - groups.length} more)` : groups.join(', ')

const enumText = (value: string | null | undefined) => (value ? getEnumLabel(value) : '')

const accessReviewCsvColumns = (directoryName: string): TExportColumn<TAccessReviewRow>[] => [
  { label: 'Directory', accessor: () => directoryName },
  { label: 'Account', accessor: ({ name }) => name },
  { label: 'Email', accessor: ({ email }) => email },
  { label: 'External ID', accessor: ({ account }) => account.externalID },
  { label: 'Type', accessor: ({ account }) => enumText(account.accountType) },
  { label: 'Account Status', accessor: ({ account }) => enumText(account.status) },
  { label: 'MFA', accessor: ({ account }) => enumText(account.mfaState) },
  { label: 'Groups', accessor: formatGroups },
  { label: 'Personnel', accessor: ({ personnel }) => personnel?.fullName },
  { label: 'Personnel Title', accessor: ({ personnel }) => personnel?.title },
  { label: 'Personnel Status', accessor: ({ personnel }) => enumText(personnel?.status) },
  { label: 'Flags', accessor: ({ flags }) => flags.join('; ') },
  { label: 'Decision', accessor: ({ decision }) => (isDecided(decision) ? enumText(decision.decision) : '') },
  { label: 'Notes', accessor: ({ decision }) => decision?.notes },
]

export const accessReviewCsv = (rows: TAccessReviewRow[], directoryName: string) => toCsvText(rows, accessReviewCsvColumns(directoryName))

const accessReviewFilePrefix = (directoryName: string) => toKebabCase(directoryName.toLowerCase()) || 'directory'

export const accessReviewFileName = (directoryName: string, date: Date) => `${accessReviewFilePrefix(directoryName)}-access-review-${format(date, 'yyyy-MM-dd')}.csv`

const EXPORT_FILE_SUFFIX = /^-access-review-\d{4}-\d{2}-\d{2}(\.csv)?$/

export const isAccessReviewExport = (directoryName: string, fileName: string) => {
  const prefix = accessReviewFilePrefix(directoryName)
  return fileName.startsWith(prefix) && EXPORT_FILE_SUFFIX.test(fileName.slice(prefix.length))
}
