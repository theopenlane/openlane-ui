import handler from 'vinext/server/app-router-entry'

const UTF8_LOCATION_HEADERS = ['cf-ipcity', 'cf-region']

const withoutUtf8LocationHeaders = (request: Request): Request => {
  if (!UTF8_LOCATION_HEADERS.some((name) => request.headers.has(name))) {
    return request
  }

  const sanitized = new Request(request)
  UTF8_LOCATION_HEADERS.forEach((name) => sanitized.headers.delete(name))
  return sanitized
}

const worker: typeof handler = {
  ...handler,
  fetch: (request, env, ctx) => handler.fetch(withoutUtf8LocationHeaders(request), env, ctx),
}

export default worker
