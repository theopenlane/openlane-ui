import { errorCodeMessages, GraphQlResponseError, invalidQueryFilterMessage, invalidRequestMessage } from '@/constants/graphQlResponseError'
import { ClientError } from 'graphql-request'

export interface GraphQLErrorExtension {
  code: GraphQlResponseError
}

export interface GraphQLError {
  message: string
  extensions: GraphQLErrorExtension
}

export interface GraphQLResponse {
  errors?: GraphQLError[]
}

export const graphQlErrorMatcher = async (response: Response, graphQlErrors: GraphQlResponseError[]): Promise<boolean> => {
  const json: GraphQLResponse = await response.json()

  if (json.errors?.length) {
    return json.errors.some((err) => {
      return err.extensions?.code && graphQlErrors.includes(err.extensions.code)
    })
  }

  return false
}

export const extractGraphQlResponseError = async (response: Response): Promise<GraphQlResponseError | null> => {
  const json = await response.json()

  if (json.errors?.length) {
    const errorCode = json.errors?.[0].extensions?.code
    if (errorCode) {
      return errorCode as GraphQlResponseError
    }
  }

  return null
}

type TGraphQlErrorInfo = {
  code?: string
  detail?: string
  reason?: string
  path: string[]
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const STRUCTURAL_PATH_SEGMENTS = new Set(['variable', 'variables', 'and', 'or', 'not'])

const toGraphQlErrorInfo = (value: unknown): TGraphQlErrorInfo | null => {
  if (!isRecord(value)) {
    return null
  }

  const extensions = isRecord(value.extensions) ? value.extensions : undefined
  const rawPath = Array.isArray(value.path) ? value.path : []

  return {
    code: typeof extensions?.code === 'string' ? extensions.code : undefined,
    detail: typeof extensions?.message === 'string' ? extensions.message : undefined,
    reason: typeof value.message === 'string' ? value.message : undefined,
    path: rawPath.filter((segment): segment is string => typeof segment === 'string' && !STRUCTURAL_PATH_SEGMENTS.has(segment)),
  }
}

const toGraphQlErrorInfos = (error: unknown): TGraphQlErrorInfo[] => {
  const raw = error instanceof ClientError ? (error.response.errors ?? []) : Array.isArray(error) ? error : []

  return raw.map(toGraphQlErrorInfo).filter((info): info is TGraphQlErrorInfo => info !== null)
}

export const isModuleAccessError = (error: unknown): boolean => toGraphQlErrorInfo(error)?.code === GraphQlResponseError.NoAccessToModuleErrorCode

export const isNotFoundError = (error: unknown): boolean => toGraphQlErrorInfos(error).some((info) => info.code === GraphQlResponseError.NotFoundErrorCode)

const RETRYABLE_CLIENT_STATUSES = new Set([408, 425, 429])

const PERMANENT_ERROR_CODES = new Set<string>([
  GraphQlResponseError.NotFoundErrorCode,
  GraphQlResponseError.ValidationErrorCode,
  GraphQlResponseError.ConflictErrorCode,
  GraphQlResponseError.UnauthorizedErrorCode,
  GraphQlResponseError.AlreadyExistsErrorCode,
  GraphQlResponseError.MaxAttemptsErrorCode,
  GraphQlResponseError.BadRequestErrorCode,
  GraphQlResponseError.NoAccessToModuleErrorCode,
  GraphQlResponseError.BulkActionIncompleteErrorCode,
  GraphQlResponseError.GraphQlValidationFailedCode,
  GraphQlResponseError.GraphQlParseFailedCode,
])

const INVALID_QUERY_CODES = new Set<string>([GraphQlResponseError.GraphQlValidationFailedCode, GraphQlResponseError.GraphQlParseFailedCode])

export const isNonRetryableGraphQlError = (error: unknown): boolean => {
  if (error instanceof ClientError) {
    const { status } = error.response

    if (status >= 400 && status < 500 && !RETRYABLE_CLIENT_STATUSES.has(status)) {
      return true
    }
  }

  const infos = toGraphQlErrorInfos(error)

  return infos.length > 0 && infos.every((info) => info.code !== undefined && PERMANENT_ERROR_CODES.has(info.code))
}

const findInvalidQueryInfo = (error: unknown): TGraphQlErrorInfo | undefined => toGraphQlErrorInfos(error).find((info) => info.code !== undefined && INVALID_QUERY_CODES.has(info.code))

const asAside = (text: string | undefined): string => {
  const trimmed = text?.trim().replace(/[.\s]+$/, '') ?? ''

  return trimmed ? ` (${trimmed})` : ''
}

const asSentence = (text: string): string => {
  const trimmed = text.trim()
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)

  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`
}

const describeInvalidQuery = (info: TGraphQlErrorInfo): string => {
  const reason = asAside(info.reason)

  return info.path.length > 0
    ? `We couldn’t run this query because “${info.path.join('.')}” is not valid${reason}. Remove or change the filter and try again. Reach out to support if the issue persists.`
    : `We couldn’t run this query${reason}. ${invalidQueryFilterMessage}`
}

const describeErrorCode = (info: TGraphQlErrorInfo): string | undefined => {
  if (!info.code) {
    return undefined
  }

  if (INVALID_QUERY_CODES.has(info.code)) {
    return describeInvalidQuery(info)
  }

  return info.detail ? asSentence(info.detail) : errorCodeMessages[info.code]
}

export const getQueryErrorDescription = (error: unknown, fallbackDescription: string): string => {
  for (const info of toGraphQlErrorInfos(error)) {
    const message = describeErrorCode(info)

    if (message) {
      return `${fallbackDescription}. ${message}`
    }
  }

  return fallbackDescription
}

type TParseError = {
  code: string
  message: string
}

const parseError = (error: unknown): TParseError | undefined => {
  if (Array.isArray(error) && error.length > 0) {
    return {
      code: error[0].extensions ? error[0].extensions.code : '',
      message: error[0].message as string,
    }
  }

  return undefined
}

const COMPLEXITY_PATTERN = /operation has complexity \d+, which exceeds the limit of \d+/

const describeComplexity = (message: string): string | undefined =>
  COMPLEXITY_PATTERN.test(message) ? 'This request is too large to process at once. Try including less related data and try again.' : undefined

const FILE_ALREADY_ATTACHED_PATTERN = /is already connected to a different (\w+)_files/

const describeFileAlreadyAttached = (message: string): string | undefined => {
  const owner = FILE_ALREADY_ATTACHED_PATTERN.exec(message)?.[1].replaceAll('_', ' ')

  return owner ? `A selected file is already attached to another ${owner}, and a file can only belong to one. Remove it there first, or upload a new copy.` : undefined
}

export class UserFacingError extends Error {
  name = 'UserFacingError'
}

export const parseErrorMessage = (error: unknown): string => {
  const unknownMessage = 'Something went wrong. Please try again.'
  if (error instanceof UserFacingError) {
    return error.message
  }
  if (findInvalidQueryInfo(error)) {
    return invalidRequestMessage
  }

  if (error instanceof ClientError) {
    const message = error.response.errors?.[0]?.message
    if (message) {
      if (message.includes('cannot be in both the sso exempt domains and allowed email domains')) {
        return "You can't add an SSO exclusion for a domain that's also in your allowed domains. Remove it from one list first."
      }

      if (message.includes('already requested to join')) {
        return 'This person has already asked to join your organization. An admin can approve it under Awaiting Response.'
      }

      if (message.includes('already been accepted or declined')) {
        return 'This invitation or request was already accepted or declined.'
      }

      return describeComplexity(message) ?? describeFileAlreadyAttached(message) ?? message
    }
  }

  const parsed = parseError(error)

  if (parsed) {
    const { code, message } = parsed
    if (message === 'organization already exists') {
      return errorCodeMessages['ORG_ALREADY_EXISTS']
    }

    const fileAlreadyAttached = describeFileAlreadyAttached(message ?? '')
    if (fileAlreadyAttached) {
      return fileAlreadyAttached
    }

    if (message !== '' && code === 'VALIDATION_ERROR') {
      return message
    }

    return errorCodeMessages[code] ?? message ?? unknownMessage
  }

  return unknownMessage
}
