'use client'

import React, { useMemo, useRef } from 'react'
import { useFormContext, Controller } from 'react-hook-form'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { type ContactQuery, type UpdateContactInput } from '@repo/codegen/src/schema'
import { type ContactFormData } from '../../../hooks/use-form-schema'
import useClickOutsideWithPortal from '@/hooks/useClickOutsideWithPortal'
import useEscapeKey from '@/hooks/useEscapeKey'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { type InternalEditingType } from '@/components/shared/crud-base/generic-sheet'
import { FormMessage } from '@theopenlane/ui/form'

type PropertiesProps = {
  isEditing: boolean
  data: ContactQuery['contact'] | undefined
  internalEditing: string | null
  setInternalEditing: InternalEditingType
  handleUpdateField?: (val: UpdateContactInput, options?: TPersistOptions) => Promise<void> | void
  isEditAllowed: boolean
}

const allProperties = ['tags']

const Properties: React.FC<PropertiesProps> = ({ isEditing, data, internalEditing, setInternalEditing, handleUpdateField, isEditAllowed }) => {
  const { control, formState, watch, resetField } = useFormContext<ContactFormData>()
  const persistField = usePersistFormField<ContactFormData>()

  const { tagOptions } = useGetTags()

  const tags = watch('tags')
  const tagValues = useMemo(() => {
    return (tags ?? [])
      .filter((item: string): item is string => typeof item === 'string')
      .map((item: string) => ({
        value: item,
        label: item,
      }))
  }, [tags])

  const renderTags = () => {
    const hasTags = data?.tags && data.tags.length > 0

    return (
      <div className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} flex flex-wrap gap-2`}>
        {hasTags ? data?.tags?.map((tag, i) => tag && <TagChip tag={tag} key={i} />) : <EmptyValue />}
      </div>
    )
  }

  const triggerRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  const blurTags = () => {
    const current = data?.tags || []
    const next = tagValues.map((item: { value: string; label: string }) => item.value)
    const changed = current.length !== next.length || current.some((val) => !next.includes(val))

    if (changed && handleUpdateField) {
      void persistField('tags', next, (options) => handleUpdateField({ tags: next }, options))
    }
  }

  useClickOutsideWithPortal(
    () => {
      setInternalEditing(null)

      if (internalEditing === 'tags') {
        blurTags()
      }
    },
    {
      refs: { triggerRef, popoverRef },
      enabled: !!internalEditing && allProperties.includes(internalEditing),
    },
  )

  useEscapeKey(
    () => {
      if (!internalEditing) {
        return
      }
      if (internalEditing === 'tags') {
        resetField('tags')
        setInternalEditing(null)
      }
    },
    { enabled: !!internalEditing && allProperties.includes(internalEditing) },
  )

  return (
    <div className="flex flex-col gap-1 w-full min-w-0">
      <span className="font-medium text-sm mb-1">Tags</span>

      {isEditing || internalEditing === 'tags' ? (
        <Controller
          name="tags"
          control={control}
          render={({ field }) => (
            <div className="w-full" ref={triggerRef}>
              <MultipleSelector
                options={tagOptions}
                hideClearAllButton
                placeholder="Add tags..."
                creatable
                commandProps={{ className: 'w-full' }}
                value={tagValues}
                onChange={(selectedOptions) => {
                  const newTags = selectedOptions.map((opt) => opt.value)
                  field.onChange(newTags)
                }}
              />
              <FormMessage error={formState.errors.tags} />
            </div>
          )}
        />
      ) : (
        <div className="min-h-[40px] flex items-center border border-transparent">
          <HoverPencilWrapper
            showPencil={isEditAllowed}
            className={`${isEditAllowed ? 'cursor-pointer' : 'cursor-not-allowed'} w-full`}
            onPencilClick={() => isEditAllowed && !isEditing && setInternalEditing('tags')}
          >
            <div onDoubleClick={() => isEditAllowed && !isEditing && setInternalEditing('tags')}>{renderTags()}</div>
          </HoverPencilWrapper>
        </div>
      )}
    </div>
  )
}

export default Properties
