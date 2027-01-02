// toHumanLabel converts a string like 'APIToken' to 'Api token' for better readability in generated code
export function toHumanLabel(input) {
  if (!input) return ''
  return (
    input
      // Split acronym followed by normal word: APIToken → API Token
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      // Split lower-to-upper: DomainDelete → Domain Delete
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .trim()
  )
}

export function toUpperSnake(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2') // camel/Pascal -> snake
    .replace(/[-\s]/g, '_')
    .toUpperCase()
}

export function getObjectNameFromBody(body) {
  if (/\brefCode\b/.test(body)) return 'refCode'
  if (/\bname\b/.test(body)) return 'name'
  if (/\btitle\b/.test(body)) return 'title'
  return 'name'
}

export function toKebab(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

// if you change this, update apps/console/src/utils/strings.ts:pluralizeTypeName also
export function pluralizeTypeName(name) {
  const lc = name.charAt(0).toLowerCase() + name.slice(1)
  if (/(?:s|x|z|ch|sh)$/.test(lc)) return lc + 'es'
  if (/[bcdfghjklmnpqrstvwxyz]y$/.test(lc)) return lc.slice(0, -1) + 'ies'
  return lc + 's'
}

export function getQueryNameFor(typeName) {
  const pluralLc = pluralizeTypeName(typeName)
  return `GET_ALL_${toUpperSnake(pluralLc)}`
}

export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function toPascalCase(str) {
  return str
    .split(/[-_]/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('')
}

export const EXCLUDED_TYPES = [
  'Notification',
  'Note',
  'MappableDomain',
  'CustomDomain',
  'DnsVerification',
  'Event',
  'File',
  'GroupMembership',
  'ProgramMembership',
  'Hush',
  'Invite',
  'OrgMembership',
  'OrgSubscription',
  'Webauthn',
  'ApiToken',
  'JobRunnerToken',
  'TrustCenterSetting',
  'UserSetting',
  'TrustCenterWatermarkConfig',
  'PersonalAccessToken',
  'OrganizationSetting',
  'GroupPermission',
  'DocumentData',
  'ControlReport',
  'PolicySummary',
  'Report',
  'ReportMembership',
]

// Fields to exclude from all queries
export const EXCLUDED_FIELDS = ['deletedAt', 'deletedBy', 'systemInternalID', 'internalNotes', 'ownerID', '__typename', 'owner']

export const WORKFLOW_ADDON_FIELDS = ['hasPendingWorkflow', 'hasWorkflowHistory']

// Edge types to exclude from associations
export const EXCLUDED_ASSOCIATIONS = ['groups', 'editors', 'viewers', 'blockedGroups', 'user', 'owner', 'organization']

export const EXCLUDED_CRUD_TYPES = ['DirectoryMembership', 'IntegrationRun', 'AssessmentPolicy', 'Report', 'ReportMembership', 'ShareLinkAccessEvent', 'AccessGrantDocument', 'AccessEvent']

const excludedTypeNames = new Set(EXCLUDED_TYPES.map((name) => name.toLowerCase()))
const excludedCrudTypeNames = new Set([...EXCLUDED_TYPES, ...EXCLUDED_CRUD_TYPES].map((name) => name.toLowerCase()))

export const isExcludedType = (typeName) => excludedTypeNames.has(typeName.toLowerCase())

export const isExcludedCrudType = (typeName) => excludedCrudTypeNames.has(typeName.toLowerCase())

export const IDENTITY_FIELD = 'id'

export const DISPLAY_FIELD_ORDER = ['refCode', 'name', 'title', 'status', 'createdAt']
