'use client'

import React, { useRef, useState } from 'react'
import { Check, MessageSquare, Pencil } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Input } from '@theopenlane/ui/input'
import { Sheet, SheetContent } from '@theopenlane/ui/sheet'
import { SlideoutHeader } from '@/components/shared/crud-base/slideout-header'
import { ReviewReviewStatus, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { ReviewStatusIconMapper } from '@/components/shared/enum-mapper/review-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { ResponsibilityCell } from '@/components/shared/crud-base/columns/responsibility-cell'
import { ResponsibilityPicker } from '@/components/shared/crud-base/form-fields/responsibility-picker'
import { normalizeResponsibilityField, responsibilityInput, type ResponsibilitySelection } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import CommentsSection from '@/components/shared/comments/comments-section'
import { useReviewComments, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { ReviewApprovedTooltip } from '@/components/pages/protected/reviews/common/review-approved-tooltip'
import { getReviewedBySource, REVIEW_INTERNAL_OWNER, REVIEW_REVIEWER } from '@/components/pages/protected/reviews/review-responsibility'
import { formatDate } from '@/utils/date'

type TAccessReviewHeaderProps = {
  review: ReviewDetailNode
  canEdit: boolean
  onUpdate: (input: UpdateReviewInput) => Promise<boolean>
  children?: React.ReactNode
}

const ownerSource = (review: ReviewDetailNode) => ({
  personnel: review.internalOwnerIdentityHolder,
  user: review.internalOwnerUser,
  group: review.internalOwnerGroup,
  stringValue: review.internalOwner,
})

const toOwnerInput = responsibilityInput(REVIEW_INTERNAL_OWNER)
const toReviewerInput = responsibilityInput(REVIEW_REVIEWER)

type TEditableTitleProps = {
  title: string
  onSave: (title: string) => Promise<boolean>
}

const EditableTitle: React.FC<TEditableTitleProps> = ({ title, onSave }) => {
  const [value, setValue] = useState<string | null>(null)
  const isCancelledRef = useRef(false)

  const save = async () => {
    if (isCancelledRef.current) return
    const next = value?.trim()
    setValue(null)
    if (next && next !== title) await onSave(next)
  }

  if (value === null) {
    return (
      <h1 className="min-w-0">
        <Button
          type="button"
          variant="transparent"
          className="h-auto max-w-full px-0 text-left text-2xl font-medium whitespace-normal"
          icon={<Pencil size={16} className="text-muted-foreground" />}
          onClick={() => {
            isCancelledRef.current = false
            setValue(title)
          }}
        >
          {title}
          <span className="sr-only">, edit title</span>
        </Button>
      </h1>
    )
  }

  return (
    <Input
      aria-label="Review title"
      className="w-full max-w-xl text-lg"
      value={value}
      autoFocus
      onChange={(event) => setValue(event.currentTarget.value)}
      onBlur={() => void save()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          isCancelledRef.current = true
          setValue(null)
        }
      }}
    />
  )
}

type TResponsibilityMetaProps = {
  label: string
  source: React.ComponentProps<typeof ResponsibilityCell>
  value: ResponsibilitySelection
  canEdit: boolean
  onChange: React.ComponentProps<typeof ResponsibilityPicker>['onChange']
}

const ResponsibilityMeta: React.FC<TResponsibilityMetaProps> = ({ label, source, value, canEdit, onChange }) => (
  <div className="flex min-w-0 items-center gap-2" role="group" aria-label={label}>
    <span className="text-muted-foreground">{label}</span>
    {canEdit ? (
      <ResponsibilityPicker value={value} onChange={onChange} placeholder="Not set" triggerClassName="h-8 w-52 py-1" />
    ) : (
      <div className="max-w-52 text-foreground">
        <ResponsibilityCell {...source} />
      </div>
    )}
  </div>
)

const ReviewCommentsSheet: React.FC<{ reviewId: string }> = ({ reviewId }) => {
  const [open, setOpen] = useState(false)
  const comments = useReviewComments(reviewId)

  return (
    <>
      <Button type="button" variant="secondary" icon={<MessageSquare size={16} />} iconPosition="left" onClick={() => setOpen(true)}>
        Comments
        {comments.totalCount > 0 && <Badge variant="secondary">{comments.totalCount}</Badge>}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent initialWidth={480} minWidth={360} header={<SlideoutHeader title="Comments" onClose={() => setOpen(false)} />}>
          <CommentsSection {...comments} showHeading={false} />
        </SheetContent>
      </Sheet>
    </>
  )
}

export const AccessReviewHeader: React.FC<TAccessReviewHeaderProps> = ({ review, canEdit, onUpdate, children }) => {
  const isCompleted = review.status === ReviewReviewStatus.COMPLETED

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {canEdit ? <EditableTitle title={review.title} onSave={(title) => onUpdate({ title })} /> : <h1 className="text-2xl font-medium">{review.title}</h1>}
        <div className="flex flex-wrap items-center gap-2">
          <ReviewCommentsSheet reviewId={review.id} />
          {children}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {review.status && (
          <span className="flex items-center gap-1.5">
            {ReviewStatusIconMapper[review.status]}
            {getEnumLabel(review.status)}
          </span>
        )}
        {review.approved && (
          <ReviewApprovedTooltip approvedAt={review.approvedAt}>
            <Badge variant="green" className="gap-1">
              <Check size={12} aria-hidden />
              Approved
            </Badge>
          </ReviewApprovedTooltip>
        )}
        <ResponsibilityMeta
          label="Owner"
          source={ownerSource(review)}
          value={normalizeResponsibilityField(ownerSource(review))}
          canEdit={canEdit && !isCompleted}
          onChange={(selection) => void onUpdate(toOwnerInput(selection))}
        />
        <ResponsibilityMeta
          label="Reviewer"
          source={getReviewedBySource(review)}
          value={normalizeResponsibilityField(getReviewedBySource(review))}
          canEdit={canEdit && !isCompleted}
          onChange={(selection) => void onUpdate(toReviewerInput(selection))}
        />
        <span>
          <span className="text-muted-foreground">{isCompleted ? 'Completed' : 'Started'}</span> {formatDate(isCompleted ? review.reviewedAt : review.createdAt)}
        </span>
      </div>
    </div>
  )
}
