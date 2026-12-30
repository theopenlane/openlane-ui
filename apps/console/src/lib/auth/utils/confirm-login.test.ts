import { parseConfirmLoginPath } from './confirm-login'

describe('parseConfirmLoginPath', () => {
  test('keeps a confirm login path and its query', () => {
    expect(parseConfirmLoginPath('/confirm-login?redirect=%2Fdashboard&organization_id=01ABC')).toBe('/confirm-login?redirect=%2Fdashboard&organization_id=01ABC')
    expect(parseConfirmLoginPath('/confirm-login')).toBe('/confirm-login')
  })

  test('rejects an empty value', () => {
    expect(parseConfirmLoginPath(undefined)).toBeNull()
    expect(parseConfirmLoginPath('')).toBeNull()
  })

  test('rejects the legacy marker value', () => {
    expect(parseConfirmLoginPath('true')).toBeNull()
  })

  test('rejects any other path', () => {
    expect(parseConfirmLoginPath('/dashboard')).toBeNull()
    expect(parseConfirmLoginPath('/confirm-login/extra')).toBeNull()
  })

  test('rejects another origin', () => {
    expect(parseConfirmLoginPath('https://evil.example/confirm-login')).toBeNull()
    expect(parseConfirmLoginPath('//evil.example/confirm-login')).toBeNull()
  })
})
