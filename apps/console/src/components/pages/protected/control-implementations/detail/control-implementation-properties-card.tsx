'use client'

import React, { useState } from 'react'
import { BadgeCheck, CalendarClock, CircleArrowRight, CircleUser, Tag, UserRound, UserRoundPen } from 'lucide-react'
import { type UpdateControlImplementationInput } from '@repo/codegen/src/schema'
import { ResponsibilityField } from '@/components/shared/crud-base/form-fields/responsibility-field'
import { Controller, useFormContext } from 'react-hook-form'
import { Card } from '@repo/ui/cardpanel'
import MultipleSelector from '@repo/ui/multiple-selector'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { type ControlImplementationDetailNode } from '@/lib/graphql-hooks/control-implementation'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import { formatDate, formatDateTime, formatTimeSince } from '@/utils/date'
import { type TFormData } from '../../controls/tabs/implementation/control-implementation-components/form/use-form-schema'
import { CONTROL_IMPLEMENTATION_DELEGATE, CONTROL_IMPLEMENTATION_OWNER } from '../control-implementation-responsibility'

const iconClass = 'h-4 w-4'

type TControlImplementationPropertiesCardProps = {
  implementation: ControlImplementationDetailNode
  isEditing: boolean
  canEdit: boolean
  handleUpdate: (input: UpdateControlImplementationInput, options?: { throwOnError?: boolean }) => Promise<void>
}

const ControlImplementationPropertiesCard: React.FC<TControlImplementationPropertiesCardProps> = ({ implementation, isEditing, canEdit, handleUpdate }) => {
  const { control, resetField } = useFormContext<TFormData>()
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const { tagOptions } = useGetTags()
  const { userMap, tokenMap, isLoading } = useAuthorMaps([implementation.createdBy, implementation.updatedBy])

  const responsibilityProps = {
    isEditing,
    isEditAllowed: canEdit,
    internalEditing,
    setInternalEditing,
    layout: 'property-row' as const,
    labelClassName: 'text-sm font-normal',
  }

  const saveResponsibility = (name: 'internalOwner' | 'delegate') => async (input: UpdateControlImplementationInput) => {
    try {
      await handleUpdate(input, { throwOnError: true })
    } catch {
      resetField(name)
    }
  }

  const renderAuthor = (id?: string | null) => (isLoading ? <Skeleton height={20} className="w-24 rounded-md" /> : <AuthorCell id={id} userMap={userMap} tokenMap={tokenMap} emptyLabel="-" />)

  return (
    <Card className="rounded-xl bg-card p-4 shadow-xs">
      <h3 className="mb-4 text-lg font-medium">Properties</h3>
      <div className="flex flex-col gap-3 [&>:last-child]:border-b-0 [&>:last-child]:pb-0">
        <ResponsibilityField
          name="internalOwner"
          label="Owner"
          fieldBaseName={CONTROL_IMPLEMENTATION_OWNER.fieldBaseName}
          stringFieldName={CONTROL_IMPLEMENTATION_OWNER.stringFieldName}
          icon={<CircleUser className={iconClass} />}
          handleUpdate={saveResponsibility('internalOwner')}
          {...responsibilityProps}
        />
        <ResponsibilityField
          name="delegate"
          label="Delegate"
          fieldBaseName={CONTROL_IMPLEMENTATION_DELEGATE.fieldBaseName}
          stringFieldName={CONTROL_IMPLEMENTATION_DELEGATE.stringFieldName}
          icon={<CircleArrowRight className={iconClass} />}
          handleUpdate={saveResponsibility('delegate')}
          {...responsibilityProps}
        />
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
