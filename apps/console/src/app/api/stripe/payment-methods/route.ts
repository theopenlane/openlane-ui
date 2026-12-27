import { NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { withBillingCustomer } from '@/lib/server/billing-customer'
import { isUsablePaymentMethod, toBillingPaymentMethod } from '@/lib/server/payment-methods'
import type { PaymentMethodsResponse, StripePaymentMethod } from '@/types/stripe'

const STRIPE_MAX_PAGE_SIZE = 100

export const GET = withBillingCustomer(async (customerId) => {
  try {
    const customer = await getStripe().customers.retrieve(customerId, {
      expand: ['invoice_settings.default_payment_method'],
    })

    if (customer.deleted) {
      return NextResponse.json({ error: 'Customer deleted' }, { status: 404 })
    }

    const defaultPM = customer.invoice_settings.default_payment_method
    const usableDefault = defaultPM && typeof defaultPM !== 'string' && isUsablePaymentMethod(defaultPM) ? defaultPM : null

    const { data } = await getStripe().paymentMethods.list({ customer: customerId, limit: STRIPE_MAX_PAGE_SIZE })
    const usable = data.filter(isUsablePaymentMethod)

    return NextResponse.json<PaymentMethodsResponse>({
      hasPaymentMethod: !!usableDefault || usable.length > 0,
      defaultPaymentMethod: usableDefault ? toBillingPaymentMethod(usableDefault) : null,
      paymentMethods: usable.flatMap((paymentMethod): StripePaymentMethod[] => {
        const billingPaymentMethod = toBillingPaymentMethod(paymentMethod)
        return billingPaymentMethod ? [billingPaymentMethod] : []
      }),
    })
  } catch (err) {
    const error = err as Error
    console.error('❌ Error fetching payment methods:', error)
    return NextResponse.json({ error: 'Failed to fetch payment methods' }, { status: 500 })
  }
})
