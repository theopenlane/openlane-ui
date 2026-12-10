'use client'

import { z } from 'zod'
import { type Value } from 'platejs'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { RiskRiskDecision, RiskRiskImpact, RiskRiskLikelihood, RiskRiskStatus } from '@repo/codegen/src/schema'

export const riskReviewSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  reviewClassificationName: z.string().optional(),
  reviewKindName: z.string().optional(),
  summary: z.string().optional(),
  details: z.custom<Value | string>().optional(),
  impact: z.enum(RiskRiskImpact).optional(),
  likelihood: z.enum(RiskRiskLikelihood).optional(),
  residualImpact: z.enum(RiskRiskImpact).optional(),
  residualLikelihood: z.enum(RiskRiskLikelihood).optional(),
  riskDecision: z.enum(RiskRiskDecision).optional(),
  status: z.enum(RiskRiskStatus).optional(),
})

export type RiskReviewFormData = z.infer<typeof riskReviewSchema>

const useRiskReviewFormSchema = (defaultValues: RiskReviewFormData) => {
  const form = useForm<RiskReviewFormData>({
    resolver: zodResolver(riskReviewSchema),
    defaultValues,
  })

  return { form }
}

export default useRiskReviewFormSchema
