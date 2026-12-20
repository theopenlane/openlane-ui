'use client'

import React, { useMemo, useState } from 'react'
import { Check, Download } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Card } from '@theopenlane/ui/cardpanel'
import { type UpdateReviewInput } from '@repo/codegen/src/schema'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { TaskStatusIconMapper } from '@/components/shared/enum-mapper/task-enum'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import FilePreviewDialog from '@/components/shared/file-preview/file-preview-dialog'
import { canOpenFilePreviewDialog } from '@/components/shared/file-preview/preview-mime'
import { getFileDisplayName, type TFile } from '@/components/shared/file-table/columns'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { RelatedControlsCell } from '@/components/shared/crud-base/columns/related-controls-cell'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { getEdgeIds } from '@/components/shared/object-association/utils'
import { isAccessReviewExport } from './access-review-accounts'
import { useDirectories } from '@/lib/graphql-hooks/directory-account'
import { useGetReviewFilesPaginated, useReviewFollowUps, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { useDownloadStoredFiles } from '@/lib/graphql-hooks/stored-file'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { formatDate, formatDateTime } from '@/utils/date'
import { pluralizeWithCount } from '@/utils/strings'
import { ACCESS_DECISIONS, countDecisions, parseDecisions } from './access-review-decisions'
import { DECISION_META, DecisionLabel } from './access-decision-meta'
import { AccessReviewHeader } from './access-review-header'
import { AccessReviewSourceCard } from './access-review-source-card'
import { CompletedDecisions } from './completed-decisions'
import { ControlLinkSection } from './control-link-section'
import { DocumentRow } from './csv-document'
import { ReviewSection } from './review-section'
import { controlLinkInput, useAccessReviewUpdates } from './use-access-review-actions'
import { useControlLink } from './use-control-link'

type TCompletedAccessReviewProps = {
  review: ReviewDetailNode
  directoryName: string
  canEditReview: boolean
}

const FollowUpTasks: React.FC<{ reviewId: string }> = ({ reviewId }) => {
  const { followUps, isPending, isError } = useReviewFollowUps(reviewId)
  const openObjectSheet = useOpenObjectSheet()
  const { convertToReadOnly } = usePlateEditor()

  if (isPending) return <Skeleton height={64} className="w-full rounded-md" />
  if (isError) return <p className="text-sm text-muted-foreground">Follow-ups could not be loaded.</p>
  if (followUps.length === 0) return <p className="text-sm text-muted-foreground">No follow-up tasks.</p>

  return followUps.map((task) => (
    <Card key={task.id} className="flex flex-col gap-2 p-4">
      <ObjectSheetLink id={task.id} kind={ObjectAssociationNodeEnum.TASK} label={task.title} onOpenSheet={openObjectSheet} />
      <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <span>{[task.assignee?.displayName, task.due ? `Due ${formatDate(task.due)}` : null].filter(Boolean).join(' · ')}</span>
        <span className="flex items-center gap-1.5">
          {TaskStatusIconMapper[task.status]}
          {getEnumLabel(task.status)}
        </span>
      </div>
      {task.details && <div className="text-sm">{convertToReadOnly(task.details, 0)}</div>}
    </Card>
  ))
}

const LinkControl: React.FC<{ review: ReviewDetailNode; onUpdate: (input: UpdateReviewInput) => Promise<boolean> }> = ({ review, onUpdate }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isLinking, setIsLinking] = useState(false)
  const link = useControlLink({ suggest: isOpen })
  const input = controlLinkInput(review, link)

  if (!isOpen) {
    return (
      <Button type="button" variant="link" className="self-start" onClick={() => setIsOpen(true)}>
        Link a control
      </Button>
    )
  }

  const save = async () => {
    setIsLinking(true)
    const isLinked = await onUpdate(input)
    setIsLinking(false)
    if (isLinked) setIsOpen(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <ControlLinkSection link={link} />
      <div className="flex gap-2">
        <Button type="button" disabled={isLinking || link.isLoading || Object.keys(input).length === 0} loading={isLinking} onClick={() => void save()}>
          Link
        </Button>
        <CancelButton className="h-9 px-3" disabled={isLinking} onClick={() => setIsOpen(false)} />
      </div>
    </div>
  )
}

export const CompletedAccessReview: React.FC<TCompletedAccessReviewProps> = ({ review, directoryName, canEditReview }) => {
  const [previewFile, setPreviewFile] = useState<TFile | null>(null)
  const decisions = useMemo(() => parseDecisions(review.metadata), [review.metadata])
  const counts = countDecisions(Object.values(decisions))
  const total = Object.keys(decisions).length

  const actions = useAccessReviewUpdates(review.id)
  const hasTasks = useHasObjectType(ObjectTypes.TASK)
  const hasControls = useHasObjectType(ObjectTypes.CONTROL)
  const { directories } = useDirectories({ directoryName })
  const { files, isPending: isFilesPending, isError: isFilesError } = useGetReviewFilesPaginated({ reviewId: review.id })
  const { mutate: downloadFiles, isPending: isDownloading } = useDownloadStoredFiles()

  const documents = files.flatMap((file) => (file ? [file] : []))
  const exportFile = documents.findLast(({ providedFileName }) => isAccessReviewExport(directoryName, providedFileName))
  const hasLinkedControls = getEdgeIds(review.controls?.edges).length + getEdgeIds(review.subcontrols?.edges).length > 0

  return (
    <div className="flex flex-col gap-6">
      <AccessReviewHeader review={review} canEdit={canEditReview} onUpdate={actions.updateFields}>
        <DisabledReasonTooltip reason={exportFile || isFilesPending ? undefined : 'This review has no exported decisions file.'}>
          <Button
            type="button"
            variant="secondary"
            icon={<Download size={16} />}
            iconPosition="left"
            disabled={!exportFile || isDownloading}
            loading={isDownloading}
            onClick={() => exportFile && downloadFiles([exportFile])}
          >
            Export
          </Button>
        </DisabledReasonTooltip>
        {canEditReview && !review.approved && (
          <Button
            type="button"
            icon={<Check size={16} />}
            iconPosition="left"
            disabled={actions.pendingAction !== null}
            loading={actions.pendingAction === 'approve'}
            onClick={() => void actions.approve()}
          >
            Approve
          </Button>
        )}
      </AccessReviewHeader>

      <AccessReviewSourceCard
        directoryName={directoryName}
        sourceDefinitionID={directories[0]?.sourceDefinitionID}
        description={`${pluralizeWithCount(total, 'account')} reviewed · Account list from ${formatDateTime(review.reviewedAt)}`}
      />

      <div className="flex max-w-3xl flex-col gap-6">
        <ReviewSection title="Summary">
          {review.summary && <p className="whitespace-pre-wrap">{review.summary}</p>}
          <div className="flex flex-wrap gap-4 text-sm">
            {ACCESS_DECISIONS.map((decision) => (
              <DecisionLabel key={decision} decision={decision}>
                {counts[decision]} {DECISION_META[decision].pastLabel}
              </DecisionLabel>
            ))}
          </div>
        </ReviewSection>
        <ReviewSection title="Documents">
          {isFilesPending ? (
            <Skeleton height={56} className="w-full rounded-md" />
          ) : documents.length > 0 ? (
            documents.map((file) => (
              <DocumentRow
                key={file.id}
                name={getFileDisplayName(file)}
                size={file.providedFileSize}
                onPreview={canOpenFilePreviewDialog(file) ? () => setPreviewFile(file) : undefined}
                onDownload={() => downloadFiles([file])}
                isDownloading={isDownloading}
              />
            ))
          ) : (
            <p className="text-sm text-muted-foreground">{isFilesError ? 'Documents could not be loaded.' : 'No documents.'}</p>
          )}
        </ReviewSection>
        <ReviewSection title="Decisions">
          <CompletedDecisions decisions={decisions} />
        </ReviewSection>
        {hasTasks && (
          <ReviewSection title="Follow-ups">
            <FollowUpTasks reviewId={review.id} />
          </ReviewSection>
        )}
        <ReviewSection title="Controls">
          {hasLinkedControls ? (
            <RelatedControlsCell controlEdges={review.controls?.edges} subcontrolEdges={review.subcontrols?.edges} />
          ) : (
            <p className="text-sm text-muted-foreground">No controls linked.</p>
          )}
          {canEditReview && hasControls && <LinkControl review={review} onUpdate={actions.updateFields} />}
        </ReviewSection>
      </div>

      <FilePreviewDialog file={previewFile} open={!!previewFile} onOpenChange={(open) => !open && setPreviewFile(null)} />
    </div>
  )
}
