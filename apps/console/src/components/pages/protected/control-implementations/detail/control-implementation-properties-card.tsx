'use client'

import React, { useState } from 'react'
import { BadgeCheck, CircleArrowRight, CircleUser } from 'lucide-react'
import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { useFormContext, useWatch } from 'react-hook-form'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { TagsPropertyRow } from '@/components/shared/property-row/tags-property-row'
import { type ControlImplementationDetailNode } from '@/lib/graphql-hooks/control-implementation'
import { formatDate } from '@/utils/date'
import { type TFormData } from '../../controls/tabs/implementation/control-implementation-components/form/use-form-schema'
import { type ResponsibilityChoice, type ResponsibilitySelection, type ResponsibilityTarget, responsibilityInput } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import { usePersistFormField } from '@/components/shared/crud-base/persist-form-field'
import { CONTROL_IMPLEMENTATION_DELEGATE, CONTROL_IMPLEMENTATION_OWNER } from '../control-implementation-responsibility'
import { useResponsibilitySuggestions } from '../responsibility-suggestions/use-responsibility-suggestions'
import { ResponsibilitySuggestionCard } from '../responsibility-suggestions/responsibility-suggestion-card'
import { type TResponsibilityRole, type TResponsibilitySuggestion } from '../responsibility-suggestions/rank-responsibility-suggestions'

const iconClass = 'h-4 w-4'

const RESPONSIBILITY_FIELDS = [
  { role: 'owner', name: 'internalOwner', label: 'Owner', target: CONTROL_IMPLEMENTATION_OWNER, icon: <CircleUser className={iconClass} /> },
  { role: 'delegate', name: 'delegate', label: 'Delegate', target: CONTROL_IMPLEMENTATION_DELEGATE, icon: <CircleArrowRight className={iconClass} /> },
] as const satisfies readonly { role: TResponsibilityRole; name: keyof TFormData; label: string; target: ResponsibilityTarget<UpdateControlImplementationInput>; icon: React.ReactNode }[]

type TControlImplementationPropertiesCardProps = {
  implementation: ControlImplementationDetailNode
  isEditing: boolean
  canEdit: boolean
  handleUpdate: (input: UpdateControlImplementationInput, options?: { throwOnError?: boolean }) => Promise<void>
}

const ControlImplementationPropertiesCard: React.FC<TControlImplementationPropertiesCardProps> = ({ implementation, isEditing, canEdit, handleUpdate }) => {
  const { control, getValues, resetField, setValue } = useFormContext<TFormData>()
  const persistField = usePersistFormField<TFormData>()
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const [owner, delegate] = useWatch({ control, name: ['internalOwner', 'delegate'] })
  const [isAccepting, setIsAccepting] = useState(false)
  const { owners, delegates, isDismissed, dismiss } = useResponsibilitySuggestions({ controlImplementationId: implementation.id, enabled: canEdit, owner, delegate })
  const fieldState: Record<TResponsibilityRole, { value: ResponsibilitySelection; suggestions: TResponsibilitySuggestion[] }> = {
    owner: { value: owner, suggestions: owners },
    delegate: { value: delegate, suggestions: delegates },
  }

  const responsibilityProps = {
    isEditing,
    isEditAllowed: canEdit,
    internalEditing,
    setInternalEditing,
    layout: 'property-row' as const,
  }

  const saveResponsibility = (name: 'internalOwner' | 'delegate') => async (input: UpdateControlImplementationInput) => {
    const saved = await persistField(name, getValues(name), (options) => handleUpdate(input, options))
    if (!saved) resetField(name)
  }

  const acceptSuggestion = async ({ name, target }: (typeof RESPONSIBILITY_FIELDS)[number], selection: ResponsibilityChoice) => {
    setIsAccepting(true)
    setValue(name, selection, { shouldDirty: true })
    await saveResponsibility(name)(responsibilityInput(target)(selection))
    setIsAccepting(false)
  }

  return (
    <PropertyCard>
      {RESPONSIBILITY_FIELDS.map((config) => {
        const { value, suggestions } = fieldState[config.role]
        return (
          <React.Fragment key={config.name}>
            <ResponsibilityField
              name={config.name}
              label={config.label}
              fieldBaseName={config.target.fieldBaseName}
              stringFieldName={config.target.stringFieldName}
              icon={config.icon}
              handleUpdate={saveResponsibility(config.name)}
              suggestions={suggestions}
              suggestionsHeading="Suggested from controls"
              {...responsibilityProps}
            />
            {canEdit && !isEditing && !value && !isDismissed(config.role) && (
              <ResponsibilitySuggestionCard
                label={config.label}
                suggestions={suggestions}
                disabled={isAccepting}
                onAccept={(selection) => void acceptSuggestion(config, selection)}
                onDismiss={() => dismiss(config.role)}
              />
            )}
          </React.Fragment>
        )
      })}
      <PropertyRow icon={<BadgeCheck className={iconClass} />} label="Verified On">
        {implementation.verificationDate && formatDate(implementation.verificationDate)}
      </PropertyRow>
      <AuditPropertyRows record={implementation} />
      <TagsPropertyRow savedTags={implementation.tags} isEditing={isEditing} canEdit={false} internalEditing={null} setInternalEditing={setInternalEditing} />
    </PropertyCard>
  )
}

export default ControlImplementationPropertiesCard
