'use client'

import React, { useId, useMemo } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Textarea } from '@theopenlane/ui/textarea'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { accessReviewCsv, followUpItems, followUpTitle, type TAccessReviewRow } from './access-review-accounts'
import { type TAccessFollowUp } from './access-review-follow-up'
import { ControlLinkSection } from './control-link-section'
import { DraftCsvDocument } from './csv-document'
import { FollowUpSection } from './follow-up-section'
import { ReviewSection } from './review-section'
import { type TControlLink } from './use-control-link'

type TReviewStepProps = {
  directoryName: string
  documentName: string
  rows: TAccessReviewRow[]
  summary: string
  onSummaryChange: (summary: string) => void
  controlLink: TControlLink
  followUp: TAccessFollowUp
  onFollowUpChange: (followUp: TAccessFollowUp) => void
  onBack: () => void
}

export const ReviewStep: React.FC<TReviewStepProps> = ({ directoryName, documentName, rows, summary, onSummaryChange, controlLink, followUp, onFollowUpChange, onBack }) => {
  const summaryId = useId()
  const hasControls = useHasObjectType(ObjectTypes.CONTROL)
  const hasTasks = useHasObjectType(ObjectTypes.TASK)
  const items = useMemo(() => followUpItems(rows), [rows])

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button type="button" variant="link" className="self-start" icon={<ArrowLeft size={16} />} iconPosition="left" onClick={onBack}>
          Back to accounts
        </Button>
        <h2 className="text-lg font-semibold">Review and Complete</h2>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={summaryId} className="font-semibold">
          Summary
        </label>
        <Textarea id={summaryId} value={summary} onChange={(event) => onSummaryChange(event.target.value)} rows={3} />
      </div>
      {hasControls && (
        <ReviewSection title="Control">
          <ControlLinkSection link={controlLink} />
        </ReviewSection>
      )}
      {hasTasks && (
        <ReviewSection title="Follow-ups">
          <FollowUpSection title={followUpTitle(directoryName, items.length)} items={items} value={followUp} onChange={onFollowUpChange} />
        </ReviewSection>
      )}
      <ReviewSection title="Documents">
        <DraftCsvDocument name={documentName} getText={() => accessReviewCsv(rows, directoryName)} />
      </ReviewSection>
    </div>
  )
}
