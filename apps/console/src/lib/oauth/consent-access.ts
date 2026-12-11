import { OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'
import { parseScope, READ_VERB, WRITE_VERB } from '@/lib/oauth/scopes'
import { toHumanLabel } from '@/utils/strings'

export const USER_SCOPE = 'openlane:user'

const ALL_OBJECTS_KEY = 'openlane'

export type OAuthAuthorizationRequest = {
  requestID: string
  clientID: string
  clientName: string
  clientURI?: string
  logoURI?: string
  scopes: string[] | null
  kind?: OauthGrantOAuthGrantKind
  defaultScopes?: string[]
}

export type AccessRow = {
  key: string
  label: string
  isAllObjects: boolean
  includesDelete: boolean
  scopes: Record<AccessVerb, string[]>
}

export type RowAccess = { read: boolean; write: boolean }

export type AccessSelection = Record<string, RowAccess>

export type AccessVerb = keyof RowAccess

export const NO_ACCESS: RowAccess = { read: false, write: false }

const unique = (values: string[]) => [...new Set(values)]

export const getGrantKind = (request: OAuthAuthorizationRequest) => request.kind || OauthGrantOAuthGrantKind.USER

export const getOfferedScopes = (request: OAuthAuthorizationRequest) => (request.defaultScopes?.length ? request.defaultScopes : (request.scopes ?? []))

export const buildAccessRows = (request: OAuthAuthorizationRequest): AccessRow[] => {
  const isPersonal = getGrantKind(request) === OauthGrantOAuthGrantKind.USER
  const rows = new Map<string, AccessRow>()

  unique(getOfferedScopes(request)).forEach((scope) => {
    if (scope === USER_SCOPE) return

    const { object, verb } = parseScope(scope)
    const isAllObjects = object === ALL_OBJECTS_KEY
    const row = rows.get(object) ?? {
      key: object,
      label: isAllObjects ? 'Everything you can access' : toHumanLabel(object),
      isAllObjects,
      includesDelete: false,
      scopes: { read: [], write: [] },
    }

    if (verb === READ_VERB) {
      row.scopes.read.push(scope)
    } else {
      row.scopes.write.push(scope)
      row.includesDelete ||= isAllObjects || verb !== WRITE_VERB
    }

    rows.set(object, row)
  })

  rows.forEach((row) => {
    if (isPersonal && row.scopes.read.length === 0) row.scopes.read.push(`${row.key}:${READ_VERB}`)
  })

  return [...rows.values()].sort((a, b) => Number(b.isAllObjects) - Number(a.isAllObjects) || a.label.localeCompare(b.label))
}

export const getDefaultSelection = (rows: AccessRow[]): AccessSelection => Object.fromEntries(rows.map((row) => [row.key, { read: true, write: row.scopes.write.length > 0 }]))

export const setRowAccess = (row: AccessRow, current: RowAccess, verb: AccessVerb, checked: boolean): RowAccess => {
  if (verb === 'write') {
    const read = checked || (current.read && row.scopes.read.length > 0)
    return { read, write: checked }
  }

  return { read: checked, write: checked && current.write }
}

export const canToggle = (row: AccessRow, verb: AccessVerb) => row.scopes[verb].length > 0

export const getInheritedAccess = (row: AccessRow, rows: AccessRow[], selection: AccessSelection): RowAccess => {
  const all = rows.find((candidate) => candidate.isAllObjects)
  if (!all || all.key === row.key) return NO_ACCESS
  const { read, write } = selection[all.key] ?? NO_ACCESS
  return { read: read || write, write }
}

export const getEffectiveAccess = (row: AccessRow, rows: AccessRow[], selection: AccessSelection): RowAccess => {
  const own = selection[row.key] ?? NO_ACCESS
  const inherited = getInheritedAccess(row, rows, selection)
  return { read: own.read || inherited.read, write: own.write || inherited.write }
}

export const getGrantedScopes = (request: OAuthAuthorizationRequest, rows: AccessRow[], selection: AccessSelection): string[] => {
  const granted = rows.flatMap((row) => {
    const { read, write } = selection[row.key] ?? NO_ACCESS
    return [...(read ? row.scopes.read : []), ...(write ? row.scopes.write : [])]
  })

  return request.scopes?.includes(USER_SCOPE) && granted.length > 0 ? [USER_SCOPE, ...granted] : granted
}
