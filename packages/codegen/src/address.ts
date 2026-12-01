export type TAddress = {
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
}

export type TAddressInput = Partial<TAddress>
