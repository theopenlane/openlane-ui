'use client'

import React, { useCallback, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { type ReviewQuery, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useGetReviewAssociations, useUpdateReview } from '@/lib/graphql-hooks/review'
import { REVIEW_ASSOCIATION_CONFIG } from '@/components/shared/object-association/association-configs'
import AssociationItemList from '@/components/shared/object-association/association-item-list'
import { buildAssociationItems } from '@/components/shared/object-association/association-items'
import AssociationSelectionCard from '@/components/shared/object-association/association-selection-card'
import { SetAssociationDialog } from '@/components/shared/object-association/set-association-dialog'
import { type TAssociationUpdateInput } from '@/components/shared/object-association/types/TObjectAssociationMap'
import { useFormAssociationSelection } from '@/components/shared/object-association/use-form-association-selection'
import { useSeedAssociationDefaults } from '@/components/shared/object-association/use-seed-association-defaults'
import { buildInitialAssociationIds } from '@/components/shared/object-association/utils'
import SectionCard from '@/components/shared/section-card/section-card'

type TReviewAssociationKey = (typeof REVIEW_ASSOCIATION_CONFIG.associationKeys)[number]

const REVIEW_SECTION_KEYS = REVIEW_ASSOCIATION_CONFIG.sectionMappings.map(({ key }) => key)

type TFormReviewingSectionProps = {
  sourceName: string
  isSeeding: boolean
  successMessage: string
}

const FormReviewingSection: React.FC<TFormReviewingSectionProps> = ({ sourceName, isSeeding, successMessage }) => {
  const { selection, applyChanges, removeItem } = useFormAssociationSelection(REVIEW_ASSOCIATION_CONFIG.associationKeys)

  return (
    <AssociationSelectionCard
      title="Reviewing"
      selection={selection}
      onApply={applyChanges}
      onRemove={removeItem}
      sourceType={REVIEW_ASSOCIATION_CONFIG.dialogConfig.sourceType}
      sourceName={sourceName}
      allowedObjectTypes={REVIEW_ASSOCIATION_CONFIG.allowedObjectTypes}
      successMessage={successMessage}
      isSeeding={isSeeding}
    />
  )
}

type TSavedReviewingSectionProps = {
  review: NonNullable<ReviewQuery['review']>
  isEditing: boolean
  isEditAllowed: boolean
}

const SavedReviewingSection: React.FC<TSavedReviewingSectionProps> = ({ review, isEditing, isEditAllowed }) => {
  const { data: associationsData, isPending: isAssociationsPending, isPlaceholderData } = useGetReviewAssociations(review.id)
  const isPending = isAssociationsPending || isPlaceholderData
  const { mutateAsync: updateReview } = useUpdateReview()

  const initialData = useMemo(() => buildInitialAssociationIds(REVIEW_ASSOCIATION_CONFIG, associationsData), [associationsData])
  useSeedAssociationDefaults(initialData, !isPending)

  const items = useMemo(() => (isPending ? [] : buildAssociationItems(REVIEW_SECTION_KEYS, associationsData?.review)), [associationsData, isPending])

  const handleUpdate = useCallback(
    async (input: TAssociationUpdateInput<TReviewAssociationKey>) => {
      await updateReview({ updateReviewId: review.id, input: input satisfies Partial<UpdateReviewInput> })
    },
    [updateReview, review.id],
  )

  if (isEditing) {
    return <FormReviewingSection sourceName={review.title} isSeeding={isPending} successMessage="Linked objects updated. Save the review to apply them." />
  }

  return (
    <SectionCard
      title="Reviewing"
      count={isPending ? undefined : items.length}
      action={
        isEditAllowed ? (
          <SetAssociationDialog
            config={REVIEW_ASSOCIATION_CONFIG.dialogConfig}
            associationsData={associationsData}
            onUpdate={handleUpdate}
            objectName={review.title}
            trigger={
              <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left">
                Link Object
              </Button>
            }
          />
        ) : undefined
      }
    >
      <AssociationItemList items={items} isLoading={isPending} interactive />
    </SectionCard>
  )
}

type TReviewReviewingSectionProps = {
  review?: ReviewQuery['review']
  isCreate: boolean
  isEditing: boolean
  isEditAllowed: boolean
}

export const ReviewReviewingSection: React.FC<TReviewReviewingSectionProps> = ({ review, isCreate, isEditing, isEditAllowed }) => {
  if (isCreate) return <FormReviewingSection sourceName="New review" isSeeding={false} successMessage="Objects added. They are linked when you create the review." />
  return review ? <SavedReviewingSection review={review} isEditing={isEditing} isEditAllowed={isEditAllowed} /> : null
}
