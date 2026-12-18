'use client'

import React, { useId } from 'react'
import { Controller } from 'react-hook-form'
import { Tag } from 'lucide-react'
import MultipleSelector from '@theopenlane/ui/multiple-selector'
import { activatable } from '@theopenlane/ui/lib/a11y'
import { FormMessage } from '@theopenlane/ui/form'
import { cn } from '@theopenlane/ui/lib/utils'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import TagChip from '@/components/shared/tag-chip.tsx/tag-chip'
import { type TInlineTagsArgs, useInlineTags } from '@/hooks/useInlineTags'
import { useGetTags } from '@/lib/graphql-hooks/tag-definition'
import { PropertyRow } from './property-row'

type TTagsPropertyRowProps = TInlineTagsArgs & {
  isEditing: boolean
  canEdit: boolean
}

export const TagsPropertyRow: React.FC<TTagsPropertyRowProps> = ({ isEditing, canEdit, ...inlineTagsArgs }) => {
  const { savedTags, setInternalEditing } = inlineTagsArgs
  const labelId = useId()
  const valueId = useId()
  const { tagOptions } = useGetTags()
  const { control, tagValues, triggerRef, isInlineEditing } = useInlineTags(inlineTagsArgs)

  return (
    <PropertyRow icon={<Tag size={16} />} label="Tags" labelId={labelId} valueRef={triggerRef}>
      {isEditing || isInlineEditing ? (
        <Controller
          name="tags"
          control={control}
          render={({ field, fieldState }) => (
            <>
              <MultipleSelector
                options={tagOptions}
                hideClearAllButton
                className="w-full"
                placeholder="Add tag..."
                creatable
                value={tagValues}
                onChange={(selected) => field.onChange(selected.map(({ value }) => value))}
              />
              <FormMessage error={fieldState.error} />
            </>
          )}
        />
      ) : (
        <div
          id={valueId}
          aria-labelledby={canEdit ? `${labelId} ${valueId}` : undefined}
          className={cn('-ml-1 flex flex-wrap gap-2 rounded-md px-1 py-0.5', canEdit && 'cursor-pointer hover:bg-accent')}
          {...activatable(canEdit ? () => setInternalEditing('tags') : undefined)}
        >
          {savedTags?.length ? savedTags.map((tag) => <TagChip key={tag} tag={tag} />) : <EmptyValue />}
        </div>
      )}
    </PropertyRow>
  )
}
