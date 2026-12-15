'use client'

import React, { useState } from 'react'
import { BadgeCheck, CalendarClock, CircleArrowRight, CircleUser, Tag, UserRound, UserRoundPen } from 'lucide-react'
import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Card } from '@theopenlane/ui/cardpanel'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { type ControlImplementationDetailNode } from '@/lib/graphql-hooks/control-implementation'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import { formatDate, formatDateTime, formatTimeSince } from '@/utils/date'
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
  const { tagOptions } = useGetTags()
  const { userMap, tokenMap, isLoading } = useAuthorMaps([implementation.createdBy, implementation.updatedBy])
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
    labelClassName: 'text-sm font-normal',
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

  const renderAuthor = (id?: string | null) => (isLoading ? <Skeleton height={20} className="w-24 rounded-md" /> : <AuthorCell id={id} userMap={userMap} tokenMap={tokenMap} emptyLabel="-" />)

  return (
    <Card className="rounded-xl bg-card p-4 shadow-xs">
      <h3 className="mb-4 text-lg font-medium">Properties</h3>
      <div className="flex flex-col gap-3 [&>:last-child]:border-b-0 [&>:last-child]:pb-0">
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
          {formatDate(implementation.verificationDate)}
        </PropertyRow>
        <PropertyRow icon={<UserRound className={iconClass} />} label="Created By">
          {renderAuthor(implementation.createdBy)}
        </PropertyRow>
        <PropertyRow icon={<CalendarClock className={iconClass} />} label="Created At">
          {formatDateTime(implementation.createdAt)}
        </PropertyRow>
        <PropertyRow icon={<UserRoundPen className={iconClass} />} label="Updated By">
          {renderAuthor(implementation.updatedBy)}
        </PropertyRow>
        <PropertyRow icon={<CalendarClock className={iconClass} />} label="Updated At">
          {formatTimeSince(implementation.updatedAt)}
        </PropertyRow>
        <PropertyRow icon={<Tag className={iconClass} />} label="Tags">
          {isEditing ? (
            <Controller
              name="tags"
              control={control}
              render={({ field }) => (
                <MultipleSelector
                  options={tagOptions}
                  hideClearAllButton
                  className="w-full"
                  placeholder="Add tag..."
                  creatable
                  value={(field.value ?? []).map((tag) => ({ value: tag, label: tag }))}
                  onChange={(options) => field.onChange(options.map(({ value }) => value))}
                />
              )}
            />
          ) : (
            <TagsCell tags={implementation.tags} />
          )}
        </PropertyRow>
      </div>
    </Card>
  )
}

export default ControlImplementationPropertiesCard
