'use client'
import { useMemo } from 'react'
import BillingEmailDialog from './billing-email-dialog'
import BillingContactDialog from './billing-contract-dialog'
import CancelSubscriptionSection from './cancel-subscription-section'
import { useOrganization } from '@/hooks/useOrganization'
import { billingSettingsStyles } from './billing-settings.styles'
import { cn } from '@theopenlane/ui/lib/utils'
import { useGetOrganizationBilling, useGetOrganizationSetting } from '@/lib/graphql-hooks/organization'
import { usePaymentMethodsQuery } from '@/lib/query-hooks/stripe'
import { Button } from '@theopenlane/ui/button'
import Invoices from './invoices'
import { Card } from '@theopenlane/ui/cardpanel'
import { CreditCard, ExternalLink } from 'lucide-react'
import { useOpenBillingPortal } from '@/hooks/useBillingPortal'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { invoiceTermsLabel, isPaidByInvoice } from '@/lib/billing/payment-methods'
import { describePaymentMethod } from '@/lib/billing/payment-method-display'
import type { Subscription } from '@/types/stripe'

type TBillingSettingsProps = {
  subscription: Subscription | null
}

const BillingSettings = ({ subscription }: TBillingSettingsProps) => {
  const { panel, section, sectionContent, emailText, paragraph, text } = billingSettingsStyles()
  const { currentOrgId } = useOrganization()
  const { data } = useGetOrganizationBilling(currentOrgId)
  const { data: settingData } = useGetOrganizationSetting(currentOrgId)
  const billingAddress = settingData?.organization.setting?.billingAddress
  const formattedAddress = [billingAddress?.line1, billingAddress?.city, billingAddress?.postalCode].filter(Boolean).join(', ')
  const email = settingData?.organization.setting?.billingEmail || ''
  const { openBillingPortal, redirecting } = useOpenBillingPortal()

  const stripeCustomerId = data?.organization.stripeCustomerID
  const { data: paymentData } = usePaymentMethodsQuery(stripeCustomerId)

  const paymentMethod = useMemo(() => {
    const method = paymentData?.defaultPaymentMethod ?? paymentData?.paymentMethods?.[0]
    return method ? describePaymentMethod(method) : null
  }, [paymentData])
  const PaymentMethodIcon = paymentMethod?.icon ?? CreditCard
  const paymentMethodFallbackLabel = isPaidByInvoice(subscription) ? invoiceTermsLabel(subscription) : paymentData?.hasPaymentMethod ? 'Payment method on file' : 'No payment method on file'

  return (
    <div id="billing-settings" className={cn(panel())}>
      <div className="mt-8 mb-4 flex justify-between items-center">
        <h2 className="text-2xl">Billing Settings</h2>
      </div>

      {/* Billing Address Section */}
      <div className={cn(section(), 'border-y')}>
        <div className="flex justify-between w-full">
          <div className="flex justify-between">
            <h3>Address</h3>
          </div>
          <div className={cn(sectionContent())}>
            <div>
              <p className={cn(text())}>The address associated with the payment information on file which will be used to process your subscription fees and displayed on your invoices.</p>
              {formattedAddress ? (
                <p className={cn(paragraph())}>
                  {formattedAddress}
                  <br />
                  {`${settingData?.organization.setting?.billingAddress?.country || ''}`}
                </p>
              ) : (
                <p className="italic">No billing address provided, please update to continue your subscription</p>
              )}
            </div>
          </div>
          <BillingContactDialog />
        </div>
      </div>

      {/* Billing Email Section */}
      <div className={cn(section(), 'border-none')}>
        <div className="flex justify-between gap-4 w-full">
          <div className="flex justify-between">
            <h3>Email</h3>
          </div>
          <div className={cn(sectionContent())}>
            <div>
              <p className={cn(text())}>The email we will use to send billing account updates and subscription information.</p>
              {email ? <p className={cn(emailText())}>{email}</p> : <p className="italic">No billing email provided, please update to continue your subscription</p>}
            </div>
          </div>
          <BillingEmailDialog />
        </div>
      </div>

      {/* Payment Method Section */}
      <h2 id="payment-method" className="text-2xl mt-8 mb-4">
        Payment Method
      </h2>
      <Card className="bg-transparent p-4 flex size-fit gap-4">
        <div className="flex gap-5 items-center">
          <PaymentMethodIcon size={16} />
          {paymentMethod ? (
            <div className="flex-col gap-1">
              <div className="flex gap-1">
                <span>{paymentMethod.label} </span>
                {paymentMethod.last4 && (
                  <>
                    {Array.from({ length: paymentMethod.maskGroups }, (_, index) => (
                      <span key={index} className="block mt-0.5">
                        ••••
                      </span>
                    ))}
                    <span className="mr-16">{paymentMethod.last4}</span>
                  </>
                )}
              </div>
              {paymentMethod.detail && <span className="text-text-informational text-sm">{paymentMethod.detail}</span>}
            </div>
          ) : (
            <p className="text-sm text-text-informational">{paymentMethodFallbackLabel}</p>
          )}
        </div>
        <DisabledReasonTooltip reason={stripeCustomerId ? null : 'This organization has no billing account yet.'}>
          <Button icon={<ExternalLink />} className="h-8 p-2 gap-1" loading={redirecting} disabled={redirecting || !stripeCustomerId} onClick={() => openBillingPortal()}>
            Manage
          </Button>
        </DisabledReasonTooltip>
      </Card>

      {/* Invoices Section */}
      <Invoices stripeCustomerId={stripeCustomerId} />

      <CancelSubscriptionSection stripeCustomerId={stripeCustomerId} hasSubscription={!!data?.organization?.orgSubscriptions?.length} />
    </div>
  )
}

export default BillingSettings
