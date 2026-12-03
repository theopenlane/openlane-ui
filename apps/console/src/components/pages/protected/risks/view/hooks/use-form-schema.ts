'use client'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { RiskFrequency, RiskRiskDecision, RiskRiskImpact, RiskRiskLikelihood, RiskRiskStatus } from '@repo/codegen/src/schema'
import { type Value } from 'platejs'
import { responsibilityFieldSchema } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'

const formSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  riskKindName: z.string().optional(),
  riskCategoryName: z.string().optional(),
  score: z.coerce.number<number>().min(0).max(100).optional(),
  impact: z.enum(RiskRiskImpact).optional(),
  likelihood: z.enum(RiskRiskLikelihood).optional(),
  status: z.enum(RiskRiskStatus).optional(),
  dueDate: z.string().optional(),
  details: z.custom<Value | string>().optional(),
  detailsJSON: z.custom<Value>().optional(),
  businessCosts: z.custom<Value | string>().optional(),
  mitigation: z.custom<Value | string>().optional(),
  tags: z.array(z.string()).optional(),
  stakeholder: responsibilityFieldSchema,
  delegate: responsibilityFieldSchema,
  residualScore: z.coerce.number<number>().min(0).max(100).optional(),
  residualImpact: z.enum(RiskRiskImpact).optional(),
  residualLikelihood: z.enum(RiskRiskLikelihood).optional(),
  reviewRequired: z.boolean().optional(),
  reviewFrequency: z.enum(RiskFrequency).optional(),
  nextReviewDueAt: z.string().optional(),
  riskDecision: z.enum(RiskRiskDecision).optional(),
  mitigatedAt: z.string().optional(),
  environmentName: z.string().optional(),
  scopeName: z.string().optional(),
  controlIDs: z.array(z.string()).optional(),
  subcontrolIDs: z.array(z.string()).optional(),
  programIDs: z.array(z.string()).optional(),
  taskIDs: z.array(z.string()).optional(),
  internalPolicyIDs: z.array(z.string()).optional(),
  procedureIDs: z.array(z.string()).optional(),
  assetIDs: z.array(z.string()).optional(),
  entityIDs: z.array(z.string()).optional(),
  scanIDs: z.array(z.string()).optional(),
  actionPlanIDs: z.array(z.string()).optional(),
  vulnerabilityIDs: z.array(z.string()).optional(),
  findingIDs: z.array(z.string()).optional(),
  reviewIDs: z.array(z.string()).optional(),
})

export type EditRisksFormData = z.infer<typeof formSchema>
export type CreateRisksFormData = z.infer<typeof formSchema>

const useFormSchema = () => {
  return {
    form: useForm<EditRisksFormData>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        name: '',
        details: '',
        mitigation: '',
        businessCosts: '',
        tags: [],
      },
    }),
  }
}

export default useFormSchema
