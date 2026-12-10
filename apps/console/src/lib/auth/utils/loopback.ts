const LOOPBACK_PROTOCOL = 'http:'
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost'])

export const isLoopbackUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return false
  }

  const url = new URL(value)

  return url.protocol === LOOPBACK_PROTOCOL && LOOPBACK_HOSTS.has(url.hostname) && !url.username && !url.password
}
