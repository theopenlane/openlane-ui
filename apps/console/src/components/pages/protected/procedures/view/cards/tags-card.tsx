'use client'

import React, { useMemo, useState } from 'react'
import { Tag } from 'lucide-react'
import { type UseFormReturn } from 'react-hook-form'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { usePersistFormField, type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'
import { InputRow } from '@theopenlane/ui/input'
import { FormControl, FormField, FormMessage } from '@theopenlane/ui/form'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { type ProcedureByIdFragment, type UpdateProcedureInput } from '@repo/codegen/src/schema.ts'
import { type CreateProcedureFormData } from '../../create/hooks/use-form-schema'
import useClickOutside from '@/hooks/useClickOutside'
import useEscapeKey from '@/hooks/useEscapeKey'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { HoverPencilWrapper } from '@/components/shared/hover-pencil-wrapper/hover-pencil-wrapper'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { useOrganizationRoles } from '@/lib/query-hooks/permissions'
import { canEdit } from '@/lib/authz/utils'
import { useSession } from 'next-auth/react'

type TTagsCardProps = {
  form: UseFormReturn<CreateProcedureFormData>
  procedure: ProcedureByIdFragment
  isEditing: boolean
  editAllowed: boolean
  handleUpdate?: (val: UpdateProcedureInput, options?: TPersistOptions) => Promise<void> | void
  activeField?: string | null
  setActiveField?: (field: string | null) => void
}

const TagsCard: React.FC<TTagsCardProps> = ({ form, procedure, isEditing, editAllowed, handleUpdate, activeField, setActiveField }) => {
  const [internalInternalEditing, setInternalInternalEditing] = useState(false)
  const isControlled = activeField !== undefined && setActiveField !== undefined
  const internalEditing = isControlled ? activeField === 'tags' : internalInternalEditing
  const setInternalEditing = (value: boolean) => {
    if (isControlled) {
      setActiveField?.(value ? 'tags' : null)
    } else {
      setInternalInternalEditing(value)
    }
  }
  const persistField = usePersistFormField<CreateProcedureFormData>()
  const { tagOptions } = useGetTags()
  const { data: permission } = useOrganizationRoles()
  const { data: session } = useSession()
  const canCreateTags = canEdit(permission?.roles, session)

  const tags = form.watch('tags')
  const tagValues = useMemo(() => {
    return (tags ?? [])
      .filter((item): item is string => typeof item === 'string')
      .map((item) => ({
        value: item,
        label: item,
      }))
  }, [tags])

  const wrapperRef = useClickOutside(() => {
    if (!internalEditing || isEditing) return
    const current = procedure.tags || []
    const next = tagValues.map((item) => item.value)

    const changed = current.length !== next.length || current.some((val) => !next.includes(val))

    if (changed && handleUpdate) {
      void persistField('tags', next, (options) => handleUpdate({ tags: next }, options))
    }

    setInternalEditing(false)
  })

  useEscapeKey(
    () => {
      setInternalEditing(false)
      form.resetField('tags')
    },
    { enabled: internalEditing },
  )

  return (
    <PropertyRow icon={<Tag size={16} />} label="Tags" valueRef={wrapperRef}>
      {isEditing || internalEditing ? (
        <InputRow className="w-full">
          <FormField
            control={form.control}
            name="tags"
            render={({ field }) => (
              <>
                <FormControl>
                  <MultipleSelector
                    options={tagOptions}
                    hideClearAllButton
                    className="w-full"
                    placeholder="Add tag..."
                    creatable={canCreateTags}
                    value={tagValues}
                    onChange={(selectedOptions) => {
                      const newTags = selectedOptions.map((opt) => opt.value)
                      field.onChange(newTags)
                    }}
                  />
                </FormControl>
                <FormMessage error={form.formState.errors.tags} />
              </>
            )}
          />
        </InputRow>
      ) : (
        <HoverPencilWrapper
          showPencil={editAllowed}
          className={`w-full ${editAllowed ? 'cursor-pointer' : 'cursor-not-allowed'}`}
          onPencilClick={() => {
            if (!isEditing && editAllowed) {
              setInternalEditing(true)
            }
          }}
        >
          <div
            onDoubleClick={() => {
              if (!isEditing && editAllowed) {
                setInternalEditing(true)
              }
            }}
          >
            {procedure.tags?.length ? (
              <div className="flex gap-2 flex-wrap">
                {procedure.tags.map((tag) => (
                  <TagChip key={tag} tag={tag} />
                ))}
              </div>
            ) : (
              <EmptyValue />
            )}
          </div>
        </HoverPencilWrapper>
      )}
    </PropertyRow>
  )
}

export default TagsCard
