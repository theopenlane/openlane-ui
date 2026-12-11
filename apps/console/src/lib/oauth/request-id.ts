const OAUTH_REQUEST_ID = /^tolq_[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/

export const isOAuthRequestId = (value?: string | null): value is string => !!value && OAUTH_REQUEST_ID.test(value)
