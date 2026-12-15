'use client'

import React, { useCallback, useRef, useState } from 'react'
import { useFormContext, useFormState, useWatch } from 'react-hook-form'
import { Pencil } from 'lucide-react'
import { Card } from '@theopenlane/ui/cardpanel'
import { Button } from '@theopenlane/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { type GetRiskByIdQuery, type RiskRiskImpact, type RiskRiskLikelihood, type UpdateRiskInput } from '@repo/codegen/src/schema'
import Skeleton from '@/components/shared/skeleton/skeleton'
import useEscapeKey from '@/hooks/useEscapeKey'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useRiskScoringMatrix } from '@/lib/graphql-hooks/risk'
import {
  effectiveRiskScore,
  hasRiskScore,
  preferredRiskScoreKind,
  RISK_SCORE_FIELDS,
  riskLevelForScore,
  riskLevelMeta,
  riskScoreInput,
  riskScoreValues,
  type TRiskScoreKind,
  type TRiskScoringModel,
} from '@/lib/risk-scoring'
import { isOneOf } from '@/utils/type-guards'
import { type EditRisksFormData } from '../view/hooks/use-form-schema'
import { RiskScoreGrid } from './risk-score-grid'
import { RiskScoreTile } from './risk-score-badge'
import { RiskVendorRatings } from './risk-vendor-ratings'
import { RiskScoringUnavailable } from './risk-scoring-unavailable'

export const SCORE_KINDS: TRiskScoreKind[] = ['inherent', 'residual']
export const isScoreKind = isOneOf(SCORE_KINDS)

export const SCORE_KIND_LABEL: Record<TRiskScoreKind, string> = { inherent: 'Inherent', residual: 'Residual' }

type TRiskScoringSectionProps = {
  risk: GetRiskByIdQuery['risk']
  canEdit: boolean
  isEditing: boolean
  handleUpdateField: (input: UpdateRiskInput) => Promise<void>
}

type TScoreSummaryRowProps = {
  label: string
  score?: number | null
  scoring: TRiskScoringModel
}

export const ScoreSummaryRow = ({ label, score, scoring }: TScoreSummaryRowProps) => {
  const level = riskLevelForScore(score, scoring.bands)
  return (
    <div className="flex items-center gap-3">
      <RiskScoreTile score={score} level={level} />
      <div className="min-w-0 text-sm">
        <p className="text-xs text-muted-foreground">{label}</p>
        {level ? <p className="font-medium">{riskLevelMeta(level).label} risk</p> : <p className="italic text-muted-foreground">{hasRiskScore(score) ? 'Outside the scoring scale' : 'Not set'}</p>}
      </div>
    </div>
  )
}

export const RiskScoringSection: React.FC<TRiskScoringSectionProps> = ({ risk, canEdit, isEditing, handleUpdateField }) => {
  const { scoring, isPending, error } = useRiskScoringMatrix()
  useQueryErrorNotification({ error, description: 'Failed to load risk scoring' })
  const { control, setValue, resetField, register } = useFormContext<EditRisksFormData>()
  const { dirtyFields } = useFormState({ control })
  const [score, impact, likelihood, residualScore, residualImpact, residualLikelihood] = useWatch({
    control,
    name: ['score', 'impact', 'likelihood', 'residualScore', 'residualImpact', 'residualLikelihood'],
  })
  const values = { score, impact, likelihood, residualScore, residualImpact, residualLikelihood }
  const [kind, setKind] = useState<TRiskScoreKind>(() => preferredRiskScoreKind(risk))
  const [isInlineEditing, setIsInlineEditing] = useState(false)
  const [wasEditing, setWasEditing] = useState(isEditing)
  if (wasEditing !== isEditing) {
    setWasEditing(isEditing)
    setIsInlineEditing(false)
  }
  const [isSaving, setIsSaving] = useState(false)
  const inFlightRef = useRef(false)

  const isEditable = canEdit && (isEditing || isInlineEditing)
  const selected = riskScoreValues(values, kind)
  const displayScore = (scoreKind: TRiskScoreKind) => {
    const fields = RISK_SCORE_FIELDS[scoreKind]
    return effectiveRiskScore(scoring, values, scoreKind, { preferFactors: !!(dirtyFields[fields.impact] || dirtyFields[fields.likelihood]) })
  }
  const hasResidualScore = hasRiskScore(displayScore('residual'))

  const stopInlineEditing = useCallback(() => setIsInlineEditing(false), [])
  useEscapeKey(stopInlineEditing, { enabled: isInlineEditing })

  const save = async (input: UpdateRiskInput) => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    setIsSaving(true)
    try {
      await handleUpdateField(input)
    } finally {
      inFlightRef.current = false
      setIsSaving(false)
    }
  }

  const handleSelect = (nextImpact: RiskRiskImpact, nextLikelihood: RiskRiskLikelihood) => {
    const fields = RISK_SCORE_FIELDS[kind]
    if (isEditing) {
      register(fields.score)
      resetField(fields.score)
      setValue(fields.impact, nextImpact, { shouldDirty: true })
      setValue(fields.likelihood, nextLikelihood, { shouldDirty: true })
      return
    }
    void save(riskScoreInput(kind, nextImpact, nextLikelihood))
  }

  const clearResidualScore = () => {
    if (isEditing) {
      Object.values(RISK_SCORE_FIELDS.residual).forEach((field) => setValue(field, undefined, { shouldDirty: true }))
      return
    }
    void save({ clearResidualScore: true, clearResidualImpact: true, clearResidualLikelihood: true })
  }

  const startResidualScoring = () => {
    setKind('residual')
    if (!isEditing) setIsInlineEditing(true)
  }

  if (!scoring && !isPending) {
    return <RiskScoringUnavailable />
  }

  if (!scoring) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]" role="status" aria-label="Loading risk scoring">
        <Skeleton height={260} className="w-full rounded-lg" />
        <Skeleton height={160} className="w-full rounded-lg" />
      </div>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <Card className="group relative space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs variant="solid" panelless value={kind} onValueChange={(value) => isScoreKind(value) && setKind(value)}>
            <TabsList className="w-fit">
              {SCORE_KINDS.map((value) => (
                <TabsTrigger key={value} value={value}>
                  {SCORE_KIND_LABEL[value]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex items-center gap-3">
            {isEditable && kind === 'residual' && hasResidualScore && (
              <Button type="button" variant="link" className="text-sm font-normal" onClick={clearResidualScore} disabled={isSaving}>
                Clear residual score
              </Button>
            )}
            {isInlineEditing && !isEditing && (
              <Button type="button" variant="link" className="text-sm font-normal" onClick={stopInlineEditing}>
                Done
              </Button>
            )}
            {canEdit && !isEditing && !isInlineEditing && (
              <Button
                type="button"
                variant="icon"
                size="icon-sm"
                icon={<Pencil size={16} />}
                descriptiveTooltipText="Edit risk scoring"
                className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() => setIsInlineEditing(true)}
              />
            )}
          </div>
        </div>

        {isEditable && <p className="text-sm text-muted-foreground">Pick the cell that matches the {kind} impact and likelihood. The score is impact × likelihood.</p>}

        <RiskScoreGrid
          scoring={scoring}
          impact={selected.impact}
          likelihood={selected.likelihood}
          onSelect={isEditable ? handleSelect : undefined}
          disabled={isSaving}
          label={`${SCORE_KIND_LABEL[kind]} risk scoring grid`}
        />
      </Card>

      <Card className="flex flex-col gap-4 p-4">
        <ScoreSummaryRow label="Inherent" score={displayScore('inherent')} scoring={scoring} />
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <ScoreSummaryRow label="Residual" score={displayScore('residual')} scoring={scoring} />
          {canEdit && !hasResidualScore && !(isEditable && kind === 'residual') && (
            <Button type="button" variant="secondary" className="w-fit" onClick={startResidualScoring}>
              Score residual risk
            </Button>
          )}
        </div>
        <RiskVendorRatings riskId={risk.id} />
      </Card>
    </div>
  )
}
