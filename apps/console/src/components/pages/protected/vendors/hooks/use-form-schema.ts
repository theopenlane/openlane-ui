'use client'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { type Value } from 'platejs'
import { EntityEntityStatus, EntityFrequency, EntityVendorTier } from '@repo/codegen/src/schema'
import { type TAddress } from '@repo/codegen/src/address'
import { responsibilityFieldSchema } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'

const addressSchema = z.object({
  line1: z.string(),
  line2: z.string(),
  city: z.string(),
  state: z.string(),
  postalCode: z.string(),
  country: z.string(),
}) satisfies z.ZodType<TAddress>

const vendorMetadataEntrySchema = z.discriminatedUnion('kind', [
  z.object({ key: z.string(), kind: z.literal('text'), value: z.string().nullable() }),
  z.object({ key: z.string(), kind: z.literal('number'), value: z.number().nullable() }),
  z.object({ key: z.string(), kind: z.literal('boolean'), value: z.boolean() }),
  z.object({ key: z.string(), kind: z.literal('json'), value: z.union([z.array(z.unknown()), z.record(z.string(), z.unknown())]) }),
])

export type TVendorMetadataEntry = z.infer<typeof vendorMetadataEntrySchema>

const formSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  displayName: z.string().optional(),
  description: z.custom<Value | string>().optional(),
  domains: z.array(z.string()).optional(),
  status: z.enum(EntityEntityStatus).optional(),
  tags: z.array(z.string()).optional(),
  annualSpend: z.number().optional(),
  approvedForUse: z.boolean().optional(),
  autoRenews: z.boolean().optional(),
  billingModel: z.string().optional(),
  contractEndDate: z.string().optional(),
  contractRenewalAt: z.string().optional(),
  contractStartDate: z.string().optional(),
  entityRelationshipStateName: z.string().optional(),
  entitySecurityQuestionnaireStatusName: z.string().optional(),
  entitySourceTypeName: z.string().optional(),
  entityCategoryName: z.string().optional(),
  environmentName: z.string().optional(),
  hasSoc2: z.boolean().optional(),
  internalOwner: responsibilityFieldSchema,
  lastReviewedAt: z.string().optional(),
  mfaEnforced: z.boolean().optional(),
  mfaSupported: z.boolean().optional(),
  nextReviewAt: z.string().optional(),
  providedServices: z.array(z.string()).optional(),
  renewalRisk: z.string().optional(),
  reviewedBy: responsibilityFieldSchema,
  riskRating: z.string().optional(),
  riskScore: z.number().optional(),
  scopeName: z.string().optional().nullable(),
  soc2PeriodEnd: z.string().optional(),
  spendCurrency: z.string().optional(),
  ssoEnforced: z.boolean().optional(),
  statusPageURL: z.string().optional(),
  reviewFrequency: z.enum(EntityFrequency).optional(),
  terminationNoticeDays: z.number().optional(),
  tier: z.enum(EntityVendorTier).optional(),
  vatNumber: z.string().optional(),
  address: addressSchema.optional(),
  vendorMetadata: z.array(vendorMetadataEntrySchema).optional(),
  assetIDs: z.array(z.string()).optional(),
  internalPolicyIDs: z.array(z.string()).optional(),
  subcontrolIDs: z.array(z.string()).optional(),
  scanIDs: z.array(z.string()).optional(),
  campaignIDs: z.array(z.string()).optional(),
  identityHolderIDs: z.array(z.string()).optional(),
  riskIDs: z.array(z.string()).optional(),
  contactIDs: z.array(z.string()).optional(),
})

export const bulkEditFieldSchema = z.object({
  approvedForUse: z.boolean().optional(),
  autoRenews: z.boolean().optional(),
  billingModel: z.string().optional(),
  entityRelationshipStateName: z.string().optional(),
  entitySecurityQuestionnaireStatusName: z.string().optional(),
  entitySourceTypeName: z.string().optional(),
  environmentName: z.string().optional(),
  hasSoc2: z.boolean().optional(),
  internalOwner: responsibilityFieldSchema,
  mfaEnforced: z.boolean().optional(),
  mfaSupported: z.boolean().optional(),
  reviewedBy: responsibilityFieldSchema,
  ssoEnforced: z.boolean().optional(),
  nextReviewAt: z.string().optional(),
  renewalRisk: z.string().optional(),
  riskRating: z.string().optional(),
  riskScore: z.number().optional(),
  scopeName: z.string().optional(),
  soc2PeriodEnd: z.string().optional(),
  spendCurrency: z.string().optional(),
  tier: z.enum(EntityVendorTier).optional(),
})

export type EditVendorFormData = z.infer<typeof formSchema>

const useFormSchema = () => {
  return {
    form: useForm<EditVendorFormData>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        name: '',
        spendCurrency: 'USD',
        billingModel: 'Monthly',
      },
    }),
  }
}

export default useFormSchema
