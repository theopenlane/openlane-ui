import 'server-only'
import type Stripe from 'stripe'
import type { StripePaymentMethod } from '@/types/stripe'

export const isUsablePaymentMethod = (paymentMethod: Stripe.PaymentMethod) => !paymentMethod.us_bank_account?.status_details?.blocked

export const toBillingPaymentMethod = (paymentMethod: Stripe.PaymentMethod): StripePaymentMethod | null => {
  if (!isUsablePaymentMethod(paymentMethod)) return null
  const { id, card, us_bank_account } = paymentMethod

  if (paymentMethod.type === 'card' && card) {
    const { brand, last4, exp_month, exp_year } = card
    return { id, type: 'card', card: { brand, last4, exp_month, exp_year } }
  }

  if (paymentMethod.type === 'us_bank_account' && us_bank_account) {
    const { bank_name, last4, account_type } = us_bank_account
    return { id, type: 'us_bank_account', us_bank_account: { bank_name, last4, account_type } }
  }

  return null
}
