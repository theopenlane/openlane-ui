const DEFAULT_CURRENCY = 'USD'

export const INVALID_CURRENCY_SYMBOL = '?'

type TCurrencyOption = {
  code: string
  name: string
  symbol: string
  symbolFormatter: Intl.NumberFormat
  priceFormatter: Intl.NumberFormat
  amountFormatter: Intl.NumberFormat
}

const LOCALE = 'en-US'

let supportedCodes: Set<string> | undefined
const currencyByCode = new Map<string, TCurrencyOption>()
let currencyOptions: TCurrencyOption[] | undefined
let currencyNames: Intl.DisplayNames | undefined

const buildCurrency = (code: string): TCurrencyOption => {
  currencyNames ??= new Intl.DisplayNames([LOCALE], { type: 'currency' })
  const symbolFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: code, currencyDisplay: 'symbol' })
  const fractionDigits = symbolFormatter.resolvedOptions().maximumFractionDigits
  return {
    code,
    name: currencyNames.of(code) ?? code,
    symbol: symbolFormatter.formatToParts(0).find((part) => part.type === 'currency')?.value ?? code,
    symbolFormatter,
    priceFormatter: new Intl.NumberFormat(LOCALE, { style: 'currency', currency: code, currencyDisplay: 'symbol', trailingZeroDisplay: 'stripIfInteger' }),
    amountFormatter: new Intl.NumberFormat(LOCALE, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }),
  }
}

export const findCurrency = (code: string | null | undefined): TCurrencyOption | undefined => {
  const normalized = (code?.trim() || DEFAULT_CURRENCY).toUpperCase()
  supportedCodes ??= new Set(Intl.supportedValuesOf('currency'))
  if (!supportedCodes.has(normalized)) return undefined

  let currency = currencyByCode.get(normalized)
  if (!currency) {
    currency = buildCurrency(normalized)
    currencyByCode.set(normalized, currency)
  }
  return currency
}

export const getCurrencyOptions = (): TCurrencyOption[] => {
  currencyOptions ??= Intl.supportedValuesOf('currency')
    .flatMap((code) => findCurrency(code) ?? [])
    .sort((a, b) => a.name.localeCompare(b.name))
  return currencyOptions
}

export const invalidCurrencyMessage = (code: string | null | undefined) => `The defined currency (${code ?? ''}) is not valid. Please choose a valid currency.`

const fallbackAmountFormatter = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formatCurrencyAmount = (amount: number | string, code?: string | null): string => {
  const value = Number(amount)
  if (!Number.isFinite(value)) return String(amount)
  return (findCurrency(code)?.amountFormatter ?? fallbackAmountFormatter).format(value)
}

const formatWith = (formatter: 'symbolFormatter' | 'priceFormatter', amount: number | string, code?: string | null): string => {
  const value = Number(amount)
  const currency = findCurrency(code)
  if (!currency || !Number.isFinite(value)) {
    return `${currency?.symbol ?? INVALID_CURRENCY_SYMBOL} ${formatCurrencyAmount(amount, code)}`
  }
  return currency[formatter].format(value)
}

export const formatCurrencyWithSymbol = (amount: number | string, code?: string | null): string => formatWith('symbolFormatter', amount, code)

export const formatPrice = (amount: number | string, code?: string | null): string => formatWith('priceFormatter', amount, code)
