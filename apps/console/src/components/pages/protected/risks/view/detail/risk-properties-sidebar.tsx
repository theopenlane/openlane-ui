'use client'

import React, { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { type UpdateRiskInput, type GetRiskByIdQuery, RiskRiskStatus, RiskFrequency, RiskRiskDecision } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { RISK_STAKEHOLDER, RISK_DELEGATE } from '../../risk-responsibility'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { useCreatableEnumOptions } from '@/lib/graphql-hooks/custom-type-enum'
import { formatDate } from '@/utils/date'
import { type EditRisksFormData } from '../hooks/use-form-schema'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { TagsPropertyRow } from '@/components/shared/property-row/tags-property-row'
import { UserRound, UserRoundCheck, Binoculars, ClipboardCheck, Maximize2, Radio, CalendarDays, RefreshCw } from 'lucide-react'
import { RiskIconMapper } from '@/components/shared/enum-mapper/risk-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { riskDecisionStyle } from '../../risk-label'
import { RiskScoreCard } from '../../scoring/risk-score-card'

const iconClass = 'h-4 w-4'

interface RiskPropertiesSidebarProps {
  data: GetRiskByIdQuery['risk']
  isEditing: boolean
  handleUpdate: (input: UpdateRiskInput, options?: TPersistOptions) => Promise<void>
  canEdit: boolean
}

const RiskPropertiesSidebar: React.FC<RiskPropertiesSidebarProps> = ({ data, isEditing, handleUpdate, canEdit: canEditRisk }) => {
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const { watch } = useFormContext<EditRisksFormData>()

  const { enumOptions: environmentOptions, onCreateOption: createEnvironment } = useCreatableEnumOptions({ field: 'environment' })
  const { enumOptions: scopeOptions, onCreateOption: createScope } = useCreatableEnumOptions({ field: 'scope' })

  const reviewRequired = watch('reviewRequired')

  const riskStatusOptions = enumToOptions(RiskRiskStatus)
  const reviewFrequencyOptions = enumToOptions(RiskFrequency)
  const riskDecisionOptions = enumToOptions(RiskRiskDecision)

  const sharedFieldProps = {
    isEditing,
    isEditAllowed: canEditRisk,
    isCreate: false,
    data,
    internalEditing,
    setInternalEditing,
    handleUpdate,
    layout: 'property-row' as const,
  }

  return (
    <>
      <PropertyCard title="Owners">
        <ResponsibilityField
          name="stakeholder"
          fieldBaseName={RISK_STAKEHOLDER.fieldBaseName}
          stringFieldName={RISK_STAKEHOLDER.stringFieldName}
          label="Stakeholder"
          icon={<UserRound className={iconClass} />}
          {...sharedFieldProps}
        />

        <ResponsibilityField
          name="delegate"
          fieldBaseName={RISK_DELEGATE.fieldBaseName}
          stringFieldName={RISK_DELEGATE.stringFieldName}
          label="Delegate"
          icon={<UserRoundCheck className={iconClass} />}
          {...sharedFieldProps}
        />
      </PropertyCard>
      <RiskScoreCard risk={data}>
        {isEditing || (data?.riskDecision && data.riskDecision !== RiskRiskDecision.NONE) ? (
          <SelectField
            name="riskDecision"
            label="Decision"
            icon={<Binoculars className={iconClass} />}
            options={riskDecisionOptions}
            useCustomDisplay={false}
            renderValue={(value) => (
              <div className="flex items-center space-x-2 text-sm">
                <span>{riskDecisionStyle(value as RiskRiskDecision, true)}</span>
              </div>
            )}
            {...sharedFieldProps}
          />
        ) : null}
      </RiskScoreCard>

      <PropertyCard title="Details">
        <SelectField
          name="status"
          label="Status"
          icon={<Binoculars className={iconClass} />}
          options={riskStatusOptions}
          useCustomDisplay={false}
          renderValue={(value) => (
            <div className="flex items-center space-x-2 text-sm">
              {RiskIconMapper[value as RiskRiskStatus]}
              <span>{getEnumLabel(value)}</span>
            </div>
          )}
          {...sharedFieldProps}
        />

        {data?.status === RiskRiskStatus.OPEN || data?.status === RiskRiskStatus.IDENTIFIED || data?.status === RiskRiskStatus.IN_PROGRESS ? (
          <TextField name="dueDate" label="Due Date" icon={<CalendarDays className={iconClass} />} type="date" {...sharedFieldProps} />
        ) : null}

        {isEditing && <CheckboxField name="reviewRequired" label="Review Required?" icon={<ClipboardCheck className={iconClass} />} {...sharedFieldProps} />}

        {reviewRequired && (
          <>
            <SelectField name="reviewFrequency" label="Frequency" icon={<RefreshCw className={iconClass} />} options={reviewFrequencyOptions} {...sharedFieldProps} />

            <TextField name="nextReviewDueAt" label="Next Review" icon={<CalendarDays className={iconClass} />} type="date" {...sharedFieldProps} />
          </>
        )}

        {!isEditing && reviewRequired && (
          <>
            <PropertyRow icon={<CalendarDays className={iconClass} />} label="Last Reviewed">
              {data?.lastReviewedAt && formatDate(data.lastReviewedAt)}
            </PropertyRow>

            <PropertyRow icon={<CalendarDays className={iconClass} />} label="Mitigated At">
              {data?.mitigatedAt && formatDate(data.mitigatedAt)}
            </PropertyRow>
          </>
        )}

        <SelectField name="environmentName" label="Environment" icon={<Maximize2 className={iconClass} />} options={environmentOptions} onCreateOption={createEnvironment} {...sharedFieldProps} />

        <SelectField name="scopeName" label="Scope" icon={<Radio className={iconClass} />} options={scopeOptions} onCreateOption={createScope} {...sharedFieldProps} />

        <AuditPropertyRows record={data} />

        <TagsPropertyRow savedTags={data.tags} isEditing={isEditing} canEdit={canEditRisk} internalEditing={internalEditing} setInternalEditing={setInternalEditing} handleUpdate={handleUpdate} />
      </PropertyCard>
    </>
  )
}

export default RiskPropertiesSidebar
