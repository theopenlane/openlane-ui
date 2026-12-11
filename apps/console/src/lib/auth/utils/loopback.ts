const LOOPBACK_PROTOCOL = 'http:'
const LOOPBACK_HOST = /^(localhost|127(\.\d{1,3}){3}|\[::1\])$/

export const isLoopbackUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return false
  }

  const url = new URL(value)

  return url.protocol === LOOPBACK_PROTOCOL && LOOPBACK_HOST.test(url.hostname) && !url.username && !url.password
}
