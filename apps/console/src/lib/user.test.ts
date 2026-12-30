import { readSsoReturnPath } from '@/lib/auth/utils/sso-intent'
import { handleSSORedirect } from './user'

const store = new Map<string, string>()
const visited: string[] = []

const globals = globalThis as unknown as { window?: unknown; localStorage?: unknown }
const originalWindow = globals.window
const originalLocalStorage = globals.localStorage

globals.window = { location: { assign: (url: string) => visited.push(url) } }
globals.localStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, String(value)),
  removeItem: (key: string) => store.delete(key),
}

afterAll(() => {
  globals.window = originalWindow
  globals.localStorage = originalLocalStorage
})

beforeEach(() => {
  store.clear()
  visited.length = 0
})

describe('handleSSORedirect', () => {
  const ssoResponse = { needs_sso: true, redirect_uri: 'https://idp.example.com/authorize' }
  const consentPath = '/cli/authorize?request=abc:def&organization_id=01JABCDEFGHJKMNPQRSTVWXYZ0'

  test('leaves for the provider and remembers the page to come back to', () => {
    expect(handleSSORedirect(ssoResponse, consentPath)).toBe(true)
    expect(visited).toEqual(['https://idp.example.com/authorize'])
    expect(readSsoReturnPath()).toBe(consentPath)
  })

  test('stores no return path when the caller gives none', () => {
    expect(handleSSORedirect(ssoResponse)).toBe(true)
    expect(visited).toEqual(['https://idp.example.com/authorize'])
    expect(readSsoReturnPath()).toBeNull()
  })

  test('stays put when the response does not need SSO', () => {
    expect(handleSSORedirect({ redirect_uri: 'https://idp.example.com/authorize' }, consentPath)).toBe(false)
    expect(handleSSORedirect({ needs_sso: true }, consentPath)).toBe(false)
    expect(visited).toEqual([])
    expect(readSsoReturnPath()).toBeNull()
  })
})

describe('handleSSORedirect — login confirmation', () => {
  const organizationId = '01JABCDEFGHJKMNPQRSTVWXYZ0'

  test('sends the user to confirm their login with the organization and return path', () => {
    expect(handleSSORedirect({ needs_login: true, target_organization_id: organizationId }, '/controls')).toBe(true)
    expect(visited).toEqual([`/confirm-login?redirect=${encodeURIComponent('/controls')}&organization_id=${organizationId}`])
  })

  test('prefers the provider redirect when both are set', () => {
    expect(handleSSORedirect({ needs_sso: true, redirect_uri: 'https://idp.example.com/authorize', needs_login: true })).toBe(true)
    expect(visited).toEqual(['https://idp.example.com/authorize'])
  })
})
