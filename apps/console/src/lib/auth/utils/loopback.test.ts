import { isLoopbackUrl } from './loopback'

/**
 * The CLI login result is delivered by navigating the browser to the URL the API returns.
 * This check is the console's own boundary: anything that is not plain http on this machine
 * must never be navigated to, whatever the API response says.
 */
describe('isLoopbackUrl — accepted targets', () => {
  test('accepts the loopback address on any port', () => {
    expect(isLoopbackUrl('http://127.0.0.1:53124/?code=abc&state=xyz')).toBe(true)
  })

  test('accepts the loopback address without a port', () => {
    expect(isLoopbackUrl('http://127.0.0.1/?code=abc')).toBe(true)
  })

  test('accepts localhost on any port', () => {
    expect(isLoopbackUrl('http://localhost:8085/?error=access_denied&state=xyz')).toBe(true)
  })
})

describe('isLoopbackUrl — refused targets', () => {
  test('refuses another host', () => {
    expect(isLoopbackUrl('http://example.com/?code=abc')).toBe(false)
  })

  test('refuses https on the loopback address', () => {
    expect(isLoopbackUrl('https://127.0.0.1:53124/?code=abc')).toBe(false)
  })

  test('refuses a host that only starts with the loopback address', () => {
    expect(isLoopbackUrl('http://127.0.0.1.example.com/?code=abc')).toBe(false)
  })

  test('refuses the loopback address used as credentials for another host', () => {
    expect(isLoopbackUrl('http://127.0.0.1@example.com/?code=abc')).toBe(false)
  })

  test('refuses credentials on the loopback address', () => {
    expect(isLoopbackUrl('http://user:pass@127.0.0.1:53124/?code=abc')).toBe(false)
  })

  test('refuses a script URL', () => {
    expect(isLoopbackUrl('javascript:alert(1)')).toBe(false)
  })

  test('refuses a relative path', () => {
    expect(isLoopbackUrl('/dashboard')).toBe(false)
  })

  test('refuses a missing value', () => {
    expect(isLoopbackUrl(undefined)).toBe(false)
    expect(isLoopbackUrl('')).toBe(false)
  })
})
