import { type TAddress } from '@repo/codegen/src/address'

export const EMPTY_ADDRESS: TAddress = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
}

type TAddressField<TPart extends keyof TAddress> = { part: TPart; label: string; placeholder: string }

export const ADDRESS_LINE1_FIELD: TAddressField<'line1'> = { part: 'line1', label: 'Address Line 1', placeholder: 'Start typing an address...' }

export const ADDRESS_DETAIL_FIELDS: TAddressField<Exclude<keyof TAddress, 'line1'>>[] = [
  { part: 'line2', label: 'Address Line 2', placeholder: 'Apt., suite, unit number, etc.' },
  { part: 'city', label: 'City', placeholder: 'City' },
  { part: 'state', label: 'State / Region', placeholder: 'State or region' },
  { part: 'postalCode', label: 'Postal Code', placeholder: 'Postal code' },
  { part: 'country', label: 'Country', placeholder: 'Country' },
]

export const formatAddressLines = ({ line1, line2, city, state, postalCode, country }: Partial<TAddress>): string[] => {
  const region = [state, postalCode].filter((part) => !!part?.trim()).join(' ')
  const locality = [city, region].filter((part) => !!part?.trim()).join(', ')
  return [line1, line2, locality, country].filter((line): line is string => !!line?.trim())
}

export const formatAddress = (address: Partial<TAddress>): string => formatAddressLines(address).join(', ')

export const isAddressEmpty = (address: Partial<TAddress> | null | undefined): boolean => Object.values(address ?? {}).every((part) => !part?.trim())
