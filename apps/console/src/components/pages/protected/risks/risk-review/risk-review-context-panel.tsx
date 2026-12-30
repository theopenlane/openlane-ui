'use client'

import React, { useState } from 'react'
import { useFormState, useWatch, type UseFormReturn } from 'react-hook-form'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { FormControl, FormField, FormItem, FormLabel } from '@theopenlane/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { RiskRiskDecision, type RiskRiskImpact, type RiskRiskLikelihood } from '@repo/codegen/src/schema'
import { CollapsiblePanel } from '@/components/shared/collapsible-panel/collapsible-panel'
import { ReadOnlyField } from '@/components/shared/read-only-field/read-only-field'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { enumToOptions, getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { RiskIconMapper, RiskStatusOptions } from '@/components/shared/enum-mapper/risk-enum'
import { useRiskScoringMatrix } from '@/lib/graphql-hooks/risk'
import { effectiveRiskScore, RISK_SCORE_FIELDS, riskScoreValues, type TRiskScoreFields, type TRiskScoreKind } from '@/lib/risk-scoring'
import { formatDate } from '@/utils/date'
import { RiskScoreGrid } from '../scoring/risk-score-grid'
import { isScoreKind, SCORE_KIND_LABEL, SCORE_KINDS, ScoreSummaryRow } from '../scoring/risk-scoring-section'
import { RiskScoringUnavailable } from '../scoring/risk-scoring-unavailable'
import { useRiskReviewContextOpen } from './risk-review-context-store'
import { RiskReviewRiskHeader } from './risk-review-risk-header'
import { type RiskReviewFormData } from './use-risk-review-form-schema'
import { type TRiskReviewRisk } from './risk-review-utils'

const RISK_DECISION_OPTIONS = enumToOptions(RiskRiskDecision)

type TRiskReviewContextPanelProps = React.ComponentProps<typeof RiskReviewRiskHeader> & {
  children: React.ReactNode
}

const RiskReviewContextPanel: React.FC<TRiskReviewContextPanelProps> = ({ risk, scores, children }) => {
  const { isOpen, setIsOpen } = useRiskReviewContextOpen()

  return (
    <CollapsiblePanel title="Context" open={isOpen} onOpenChange={setIsOpen} summary={<RiskReviewRiskHeader risk={risk} scores={scores} />}>
      <div className="@container flex flex-col gap-4">{children}</div>
    </CollapsiblePanel>
  )
}

type TRiskReviewContextEditorProps = {
  risk: TRiskReviewRisk
  form: UseFormReturn<RiskReviewFormData>
  canEditRisk: boolean
}

export const RiskReviewContextEditor: React.FC<TRiskReviewContextEditorProps> = ({ risk, form, canEditRisk }) => {
  const { scoring, isPending } = useRiskScoringMatrix()
  const [kind, setKind] = useState<TRiskScoreKind>('residual')
  const [impact, likelihood, residualImpact, residualLikelihood] = useWatch({ control: form.control, name: ['impact', 'likelihood', 'residualImpact', 'residualLikelihood'] })
  const values: TRiskScoreFields = { score: risk.score, impact, likelihood, residualScore: risk.residualScore, residualImpact, residualLikelihood }
  const selected = riskScoreValues(values, kind)
  const { dirtyFields } = useFormState({ control: form.control })
  const displayScore = (scoreKind: TRiskScoreKind) => {
    const fields = RISK_SCORE_FIELDS[scoreKind]
    return effectiveRiskScore(scoring, values, scoreKind, { preferFactors: !!(dirtyFields[fields.impact] || dirtyFields[fields.likelihood]) })
  }
  const displayedScores: TRiskScoreFields = { ...values, score: displayScore('inherent'), residualScore: displayScore('residual') }

  const handleSelect = (nextImpact: RiskRiskImpact, nextLikelihood: RiskRiskLikelihood) => {
    const fields = RISK_SCORE_FIELDS[kind]
    form.setValue(fields.impact, nextImpact, { shouldDirty: true })
    form.setValue(fields.likelihood, nextLikelihood, { shouldDirty: true })
  }

  return (
    <RiskReviewContextPanel risk={risk} scores={displayedScores}>
      <div className="@container flex flex-col gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs variant="solid" panelless value={kind} onValueChange={(value) => isScoreKind(value) && setKind(value)}>
            <TabsList className="w-fit">
              {SCORE_KINDS.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {SCORE_KIND_LABEL[value]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {canEditRisk && <p className="text-sm text-muted-foreground">Pick the cell that matches the {kind} impact and likelihood.</p>}
        </div>

        {!scoring && !isPending ? (
          <RiskScoringUnavailable />
        ) : !scoring ? (
          <Skeleton height={220} className="w-full rounded-lg" role="status" aria-label="Loading risk scoring" />
        ) : (
          <div className="grid gap-4 @lg:grid-cols-[minmax(0,1fr)_180px]">
            <RiskScoreGrid
              scoring={scoring}
              impact={selected.impact}
              likelihood={selected.likelihood}
              onSelect={canEditRisk ? handleSelect : undefined}
              label={`${SCORE_KIND_LABEL[kind]} risk scoring grid`}
            />
            <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
              <ScoreSummaryRow label="Inherent" score={displayedScores.score} scoring={scoring} />
              <div className="border-t border-border pt-3">
                <ScoreSummaryRow label="Residual" score={displayedScores.residualScore} scoring={scoring} />
              </div>
              {risk.lastReviewedAt && <p className="border-t border-border pt-3 text-xs text-muted-foreground">Last review {formatDate(risk.lastReviewedAt)}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-3 border-t border-border pt-4 @md:grid-cols-2">
        <FormField
          control={form.control}
          name="riskDecision"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Risk Decision</FormLabel>
              <Select value={field.value ?? ''} onValueChange={field.onChange} disabled={!canEditRisk}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select decision" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {RISK_DECISION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Risk Status</FormLabel>
              <Select value={field.value ?? ''} onValueChange={field.onChange} disabled={!canEditRisk}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {RiskStatusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <span className="flex items-center gap-2">
                        {RiskIconMapper[option.value]}
                        {option.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
      </div>
    </RiskReviewContextPanel>
  )
}

type TRiskReviewContextSummaryProps = {
  risk: TRiskReviewRisk
}

export const RiskReviewContextSummary: React.FC<TRiskReviewContextSummaryProps> = ({ risk }) => {
  const { scoring, isPending } = useRiskScoringMatrix()

  return (
    <RiskReviewContextPanel risk={risk}>
      <div className="grid gap-4 border-t border-border pt-4 @md:grid-cols-3">
        {scoring ? (
          <>
            <ScoreSummaryRow label="Inherent" score={effectiveRiskScore(scoring, risk, 'inherent')} scoring={scoring} />
            <ScoreSummaryRow label="Residual" score={effectiveRiskScore(scoring, risk, 'residual')} scoring={scoring} />
          </>
        ) : isPending ? (
          <>
            <Skeleton height={40} className="w-full rounded-md" />
            <Skeleton height={40} className="w-full rounded-md" />
          </>
        ) : (
          <div className="@md:col-span-2">
            <RiskScoringUnavailable />
          </div>
        )}
        <ReadOnlyField label="Risk Decision">{risk.riskDecision ? getEnumLabel(risk.riskDecision) : null}</ReadOnlyField>
      </div>
    </RiskReviewContextPanel>
  )
}
