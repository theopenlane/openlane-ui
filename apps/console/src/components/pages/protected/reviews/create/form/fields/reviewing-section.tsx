'use client'

import React, { useCallback, useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { type ReviewQuery, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { useGetReviewAssociations, useUpdateReview } from '@/lib/graphql-hooks/review'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { REVIEW_ASSOCIATION_CONFIG } from '@/components/shared/object-association/association-configs'
import AssociationItemLink from '@/components/shared/object-association/association-item-link'
import { buildAssociationItems, getAssociationItemKey, getAssociationItemTypeLabel, type TAssociationItem } from '@/components/shared/object-association/association-items'
import { SetAssociationDialog } from '@/components/shared/object-association/set-association-dialog'
import { AssociateObjectsDialog } from '@/components/shared/object-association/picker/associate-objects-dialog'
import { type TAssociationUpdateInput } from '@/components/shared/object-association/types/TObjectAssociationMap'
import { type TAssociationItemStatus, useAssociationItems } from '@/components/shared/object-association/use-association-items'
import { useFormAssociationSelection } from '@/components/shared/object-association/use-form-association-selection'
import { useSeedAssociationDefaults } from '@/components/shared/object-association/use-seed-association-defaults'
import { buildInitialAssociationIds } from '@/components/shared/object-association/utils'
import ReviewSectionCard from './review-section-card'

type TReviewAssociationKey = (typeof REVIEW_ASSOCIATION_CONFIG.associationKeys)[number]

type TReviewingItem = TAssociationItem & { status?: TAssociationItemStatus }

const REVIEW_OBJECT_TYPES = REVIEW_ASSOCIATION_CONFIG.allowedObjectTypes
const REVIEW_SECTION_KEYS = REVIEW_ASSOCIATION_CONFIG.sectionMappings.map(({ key }) => key)

type TReviewingListProps = {
  items: TReviewingItem[]
  isLoading: boolean
  interactive: boolean
  action?: React.ReactNode
  onRemove?: (item: TAssociationItem) => void
}

const ReviewingItemName: React.FC<{ item: TReviewingItem; interactive: boolean }> = ({ item, interactive }) => {
  if (item.status === 'loading') return <Skeleton height={14} className="w-full max-w-[220px] rounded-md" />
  if (item.status === 'unavailable') return <span className="text-muted-foreground italic">Unavailable</span>
  return <AssociationItemLink item={item} interactive={interactive} />
}

const ReviewingList: React.FC<TReviewingListProps> = ({ items, isLoading, interactive, action, onRemove }) => (
  <ReviewSectionCard title="Reviewing" count={isLoading ? undefined : items.length} action={action}>
    {items.length === 0 ? (
      <div className="rounded-md border border-dashed px-4 py-3 text-center text-sm text-muted-foreground">{isLoading ? 'Loading linked objects...' : 'No objects linked yet'}</div>
    ) : (
      <ul className="divide-y rounded-md border text-sm">
        {items.map((item) => (
          <li key={getAssociationItemKey(item)} className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
            <span className="w-28 shrink-0 text-muted-foreground">{getAssociationItemTypeLabel(item.kind)}</span>
            <span className="min-w-0 flex-1 basis-32 truncate">
              <ReviewingItemName item={item} interactive={interactive} />
            </span>
            {onRemove && (
              <Button type="button" variant="icon" size="icon-sm" descriptiveTooltipText={`Remove ${item.name || 'object'}`} onClick={() => onRemove(item)}>
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
    )}
  </ReviewSectionCard>
)

const linkObjectButton = (onClick?: () => void) => (
  <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left" onClick={onClick}>
    Link Object
  </Button>
)

type TFormReviewingSectionProps = {
  sourceName: string
  isSeeding: boolean
  successMessage: string
}

const FormReviewingSection: React.FC<TFormReviewingSectionProps> = ({ sourceName, isSeeding, successMessage }) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const { selection, applyChanges, removeItem } = useFormAssociationSelection(REVIEW_ASSOCIATION_CONFIG.associationKeys)
  const { items, isLoading } = useAssociationItems(selection, REVIEW_OBJECT_TYPES)

  return (
    <>
      <ReviewingList items={items} isLoading={isSeeding || isLoading} interactive={false} action={linkObjectButton(() => setIsDialogOpen(true))} onRemove={removeItem} />
      <AssociateObjectsDialog
        sourceType={REVIEW_ASSOCIATION_CONFIG.dialogConfig.sourceType}
        sourceName={sourceName}
        initialData={isSeeding ? undefined : selection}
        allowedObjectTypes={REVIEW_OBJECT_TYPES}
        successMessage={successMessage}
        onSave={applyChanges}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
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
    <ReviewingList
      items={items}
      isLoading={isPending}
      interactive
      action={
        isEditAllowed ? (
          <SetAssociationDialog config={REVIEW_ASSOCIATION_CONFIG.dialogConfig} associationsData={associationsData} onUpdate={handleUpdate} objectName={review.title} trigger={linkObjectButton()} />
        ) : undefined
      }
    />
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
