import { type TAddress } from '@repo/codegen/src/address'

export const EMPTY_ADDRESS: TAddress = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
}

export const formatAddressLines = ({ line1, line2, city, state, postalCode, country }: Partial<TAddress>): string[] => {
  const region = [state, postalCode].filter((part) => !!part?.trim()).join(' ')
  const locality = [city, region].filter((part) => !!part?.trim()).join(', ')
  return [line1, line2, locality, country].filter((line): line is string => !!line?.trim())
}

export const formatAddress = (address: Partial<TAddress>): string => formatAddressLines(address).join(', ')

export const isAddressEmpty = (address: Partial<TAddress> | null | undefined): boolean => Object.values(address ?? {}).every((part) => !part?.trim())
