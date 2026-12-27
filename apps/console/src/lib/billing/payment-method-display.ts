import { CreditCard, Landmark, type LucideIcon } from 'lucide-react'
import type { StripePaymentMethod } from '@/types/stripe'
import { capitalizeFirstLetter } from '@/lib/auth/utils/strings'

type TPaymentMethodDisplay = {
  icon: LucideIcon
  label: string
  last4: string | null
  maskGroups: number
  detail: string | null
}

const formatExpiry = (month: number, year: number) => `Expires ${String(month).padStart(2, '0')}/${String(year).slice(-2)}`

export const describePaymentMethod = (paymentMethod: StripePaymentMethod): TPaymentMethodDisplay => {
  switch (paymentMethod.type) {
    case 'card': {
      const { brand, last4, exp_month, exp_year } = paymentMethod.card
      return { icon: CreditCard, label: capitalizeFirstLetter(brand), last4, maskGroups: 3, detail: formatExpiry(exp_month, exp_year) }
    }
    case 'us_bank_account': {
      const { bank_name, last4, account_type } = paymentMethod.us_bank_account
      return { icon: Landmark, label: bank_name || 'Bank account', last4, maskGroups: 1, detail: account_type ? `${capitalizeFirstLetter(account_type)} account` : null }
    }
  }
}
