import { SquareArrowDown, SquareArrowRight, SquareArrowUpRight, SquareArrowUp, ArrowRightLeft, Wrench, ShieldCheck, Ban, type LucideIcon } from 'lucide-react'

import { RiskRiskDecision, RiskRiskLikelihood, RiskRiskStatus } from '@repo/codegen/src/schema'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { RiskIconMapper } from '@/components/shared/enum-mapper/risk-enum'
import React, { useRef } from 'react'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import { RISK_CATEGORY_ENUM, RISK_KIND_ENUM, useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { type EditRisksFormData } from './view/hooks/use-form-schema'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { cn } from '@theopenlane/ui/lib/utils'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip'
import { CreatableCustomTypeEnumSelect } from '@/components/shared/custom-type-enum-select/creatable-custom-type-enum-select'
import { useRiskScoringMatrix } from '@/lib/graphql-hooks/risk'

interface RiskLabelProps {
  fieldName?: keyof EditRisksFormData
  likelihood?: RiskRiskLikelihood
  status?: RiskRiskStatus
  riskCategoryName?: string
  riskKindName?: string
  isEditing: boolean
  onChange?: (value: string | number) => void
  onClose?: () => void
  selectFieldClassname?: string | undefined
  showIcon?: boolean
}

export const RiskLabel = ({ fieldName, likelihood, riskCategoryName, riskKindName, status, isEditing, onChange, onClose, selectFieldClassname, showIcon = true }: RiskLabelProps) => {
  const triggerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const { enumOptions: riskKindOptions, onCreateOption: createRiskKind } = useCreatableEnumOptions(RISK_KIND_ENUM)

  const { enumOptions: riskCategoryOptions, onCreateOption: createRiskCategory } = useCreatableEnumOptions(RISK_CATEGORY_ENUM)

  useClickOutsideWithPortal(
    () => {
      if (isEditing) onClose?.()
    },
    {
      refs: { triggerRef, popoverRef },
      enabled: isEditing,
    },
  )

  if (isEditing) {
    if (fieldName === 'likelihood') {
      return (
        <Select value={likelihood} onValueChange={(val) => onChange?.(val)}>
          <SelectTrigger aria-label={likelihood ? `Likelihood: ${getEnumLabel(likelihood)}` : 'Select likelihood'} className={cn('w-35', selectFieldClassname)}>
            <SelectValue className="text-muted-foreground" placeholder="Select likelihood" />
          </SelectTrigger>
          <SelectContent ref={popoverRef}>
            <RiskLikelihoodItems />
          </SelectContent>
        </Select>
      )
    }

    if (fieldName === 'status') {
      return (
        <Select value={status} onValueChange={(v) => onChange?.(v)}>
          <SelectTrigger aria-label={status ? `Status: ${getEnumLabel(status)}` : 'Select status'} className={cn('w-35', selectFieldClassname)}>
            <SelectValue className="text-muted-foreground" placeholder="Select status" />
          </SelectTrigger>

          <SelectContent ref={popoverRef}>
            {Object.values(RiskRiskStatus).map((s) => (
              <SelectItem key={s} value={s}>
                {getEnumLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }
  }

  if (fieldName === 'riskKindName' && isEditing) {
    return (
      <div ref={triggerRef}>
        <CreatableCustomTypeEnumSelect
          itemLabel="risk type"
          value={riskKindName}
          options={riskKindOptions ?? []}
          onValueChange={(val) => onChange?.(val)}
          onCreateOption={createRiskKind}
          placeholder="Select type"
          triggerClassName={cn('w-40', selectFieldClassname)}
          contentRef={popoverRef}
        />
      </div>
    )
  }

  if (fieldName === 'riskCategoryName' && isEditing) {
    return (
      <div ref={triggerRef}>
        <CreatableCustomTypeEnumSelect
          itemLabel="category"
          value={riskCategoryName}
          options={riskCategoryOptions ?? []}
          onValueChange={(val) => onChange?.(val)}
          onCreateOption={createRiskCategory}
          triggerClassName={cn('w-40', selectFieldClassname)}
          contentRef={popoverRef}
        />
      </div>
    )
  }

  // Non-editing display below
  if (likelihood) {
    return riskLikelihoodStyle(likelihood, showIcon)
  }

  if (status) {
    return (
      <div className="flex gap-2 items-center text-sm">
        {RiskIconMapper[status]}
        {getEnumLabel(status)}
      </div>
    )
  }

  if (fieldName === 'riskKindName') {
    return (
      <div className="text-sm flex items-center min-w-0">
        <CustomTypeEnumValue value={riskKindName} options={riskKindOptions ?? []} placeholder="-" />
      </div>
    )
  }

  if (fieldName === 'riskCategoryName') {
    return (
      <div className="text-sm flex items-center min-w-0">
        <CustomTypeEnumValue value={riskCategoryName} options={riskCategoryOptions ?? []} placeholder="-" />
      </div>
    )
  }

  return null
}

export default RiskLabel

const RiskLikelihoodItems = () => {
  const { scoring } = useRiskScoringMatrix()
  const values = scoring?.likelihoods.map((option) => option.value) ?? Object.values(RiskRiskLikelihood)
  return values.map((value) => (
    <SelectItem key={value} value={value}>
      {getEnumLabel(value)}
    </SelectItem>
  ))
}

const RISK_LIKELIHOOD_STYLE: Record<RiskRiskLikelihood, { icon: LucideIcon; className: string }> = {
  [RiskRiskLikelihood.RARE]: { icon: SquareArrowDown, className: 'text-green-500' },
  [RiskRiskLikelihood.UNLIKELY]: { icon: SquareArrowDown, className: 'text-green-500' },
  [RiskRiskLikelihood.LIKELY]: { icon: SquareArrowRight, className: 'text-yellow-500' },
  [RiskRiskLikelihood.HIGHLY_LIKELY]: { icon: SquareArrowUpRight, className: 'text-orange-500' },
  [RiskRiskLikelihood.ALMOST_CERTAIN]: { icon: SquareArrowUp, className: 'text-red-500' },
}

export const riskLikelihoodStyle = (likelihood: RiskRiskLikelihood, showIcon: boolean): React.ReactNode => {
  const style = RISK_LIKELIHOOD_STYLE[likelihood]
  const Icon = style?.icon ?? SquareArrowRight
  return (
    <div className="flex gap-2 items-center text-sm">
      {showIcon && <Icon size={16} strokeWidth={1.5} className={style?.className ?? 'text-muted-foreground'} />}
      {getEnumLabel(likelihood)}
    </div>
  )
}

export const riskDecisionStyle = (decision: RiskRiskDecision, showIcon: boolean): React.ReactNode => {
  switch (decision) {
    case RiskRiskDecision.ACCEPT:
      return (
        <div className="flex gap-2 items-center text-sm">
          {showIcon && <ShieldCheck size={16} strokeWidth={1.5} className="text-green-500" />}
          Accept
        </div>
      )
    case RiskRiskDecision.AVOID:
      return (
        <div className="flex gap-2 items-center text-sm">
          {showIcon && <Ban size={16} strokeWidth={1.5} className="text-red-500" />}
          Avoid
        </div>
      )
    case RiskRiskDecision.MITIGATE:
      return (
        <div className="flex gap-2 items-center text-sm">
          {showIcon && <Wrench size={16} strokeWidth={1.5} className="text-blue-500" />}
          Mitigate
        </div>
      )
    case RiskRiskDecision.TRANSFER:
      return (
        <div className="flex gap-2 items-center text-sm">
          {showIcon && <ArrowRightLeft size={16} strokeWidth={1.5} className="text-purple-500" />}
          Transfer
        </div>
      )
    default:
      return <div className="flex gap-2 items-center text-sm">-</div>
  }
}
