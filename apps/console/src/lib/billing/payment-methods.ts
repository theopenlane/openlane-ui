import type { Subscription, SubscriptionSchedule } from '@/types/stripe'
import { currentAndFuturePhases } from '@/lib/billing/schedule-phases'

const SEND_INVOICE = 'send_invoice'

type TInvoiceTerms = Pick<Subscription, 'collection_method' | 'days_until_due'>

export const isPaidByInvoice = (subscription: TInvoiceTerms | null | undefined): subscription is TInvoiceTerms => subscription?.collection_method === SEND_INVOICE

export const billsByInvoiceThroughout = (schedule: SubscriptionSchedule | null | undefined, subscription: TInvoiceTerms | null | undefined) => {
  const phases = currentAndFuturePhases(schedule)
  if (!schedule || phases.length === 0) return isPaidByInvoice(subscription)
  return phases.every((phase) => (phase.collection_method ?? schedule.default_settings.collection_method) === SEND_INVOICE)
}

export const invoiceTermsLabel = ({ days_until_due }: TInvoiceTerms) => (days_until_due ? `Paid by invoice, Net ${days_until_due}` : 'Paid by invoice')
