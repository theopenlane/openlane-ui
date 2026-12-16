const firstHeaderValue = (request: Request, name: string) => request.headers.get(name)?.split(',')[0].trim()

export const getRequestHost = (request: Request) => firstHeaderValue(request, 'x-forwarded-host') || request.headers.get('host') || new URL(request.url).host

export const getRequestOrigin = (request: Request) => {
  const protocol = firstHeaderValue(request, 'x-forwarded-proto') || new URL(request.url).protocol.replace(':', '')
  return new URL(`${protocol}://${getRequestHost(request)}`).origin
}
