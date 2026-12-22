'use client'

import React from 'react'
import { CalendarClock, Eye, Factory, Gauge, LockOpen, Tag, Tags } from 'lucide-react'
import { type UpdateFindingInput } from '@repo/codegen/src/schema'
import { CheckboxField } from '@/components/shared/crud-base/form-fields/checkbox-field'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { type FindingDetailNode } from '@/lib/graphql-hooks/finding'
import { formatDateTime } from '@/utils/date'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'

const iconClass = 'h-4 w-4'
const noopSetInternalEditing = () => undefined

const FLAG_ROWS = [
  { name: 'open', label: 'Open', icon: LockOpen },
  { name: 'production', label: 'Affects production', icon: Factory },
  { name: 'public', label: 'Publicly disclosed', icon: Eye },
] as const

type TFindingAdditionalDetailsCardProps = {
  finding: FindingDetailNode
  isEditing: boolean
  canEdit: boolean
  handleUpdate: (input: UpdateFindingInput, options?: TPersistOptions) => Promise<void>
}

const FindingAdditionalDetailsCard: React.FC<TFindingAdditionalDetailsCardProps> = ({ finding, isEditing, canEdit, handleUpdate }) => {
  const timestamps = [
    { label: 'Reported', value: finding.reportedAt },
    { label: 'Last observed', value: finding.eventTime },
    { label: 'Source updated', value: finding.sourceUpdatedAt },
  ].filter(({ value }) => !!value)

  return (
    <PropertyCard title="Additional Details">
      {isEditing ? (
        FLAG_ROWS.map(({ name, label, icon: Icon }) => (
          <CheckboxField
            key={name}
            name={name}
            label={label}
            icon={<Icon className={iconClass} />}
            layout="property-row"
            isEditing
            isEditAllowed={canEdit}
            isCreate={false}
            data={finding}
            internalEditing={null}
            setInternalEditing={noopSetInternalEditing}
            handleUpdate={handleUpdate}
          />
        ))
      ) : (
        <>
          {finding.category?.trim() && (
            <PropertyRow icon={<Tag className={iconClass} />} label="Category">
              {finding.category}
            </PropertyRow>
          )}
          {finding.findingClass?.trim() && (
            <PropertyRow icon={<Tags className={iconClass} />} label="Class">
              {getEnumLabel(finding.findingClass)}
            </PropertyRow>
          )}
          {typeof finding.numericSeverity === 'number' && finding.numericSeverity > 0 && (
            <PropertyRow icon={<Gauge className={iconClass} />} label="Numeric severity">
              {finding.numericSeverity}
            </PropertyRow>
          )}
          {FLAG_ROWS.map(({ name, label, icon: Icon }) => (
            <PropertyRow key={name} icon={<Icon className={iconClass} />} label={label}>
              {finding[name] ? 'Yes' : 'No'}
            </PropertyRow>
          ))}
          {timestamps.map(({ label, value }) => (
            <PropertyRow key={label} icon={<CalendarClock className={iconClass} />} label={label}>
              {formatDateTime(value)}
            </PropertyRow>
          ))}
        </>
      )}
    </PropertyCard>
  )
}

export default FindingAdditionalDetailsCard
