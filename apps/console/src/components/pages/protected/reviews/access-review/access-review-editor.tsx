'use client'

import React, { useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useNavigationGuard } from 'nextjs-nav-guard'
import { CheckCheck } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import CancelDialog from '@/components/shared/cancel-dialog/cancel-dialog'
import { DisabledReasonTooltip } from '@/components/shared/disabled-reason-tooltip/disabled-reason-tooltip'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { sessionReviewerUserId } from '@/components/pages/protected/reviews/review-responsibility'
import { useAccessReviewAccounts } from '@/lib/graphql-hooks/directory-account'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { formatDateTime } from '@/utils/date'
import { pluralizeWithCount } from '@/utils/strings'
import { accessReviewFileName, buildAccessReviewRows, countDecided, defaultAccessReviewSummary, isActiveAccount, rowsInScope, scopeIncludesInactive, withDecisions } from './access-review-accounts'
import { countDecisions } from './access-review-decisions'
import { AccessReviewHeader } from './access-review-header'
import { AccessReviewSourceCard } from './access-review-source-card'
import { defaultFollowUpDue, type TAccessFollowUp } from './access-review-follow-up'
import { AccountsStep } from './accounts-step'
import { ReviewStep } from './review-step'
import { useAccessReviewActions } from './use-access-review-actions'
import { useAccessReviewDraft } from './use-access-review-draft'
import { useControlLink } from './use-control-link'
import { useDirectorySync } from './use-directory-sync'

type TAccessReviewEditorProps = {
  review: ReviewDetailNode
  directoryName: string
  canEditReview: boolean
}

export const AccessReviewEditor: React.FC<TAccessReviewEditorProps> = ({ review, directoryName, canEditReview }) => {
  const { data: session } = useSession()
  const [isReviewing, setIsReviewing] = useState(false)
  const [followUpEdit, setFollowUpEdit] = useState<TAccessFollowUp | null>(null)
  const [openedAt] = useState(() => new Date())
  const { accounts, withPersonnel, isPending, isError, error, refetch } = useAccessReviewAccounts(directoryName)
  const draft = useAccessReviewDraft(review)
  const sync = useDirectorySync(accounts)
  const controlLink = useControlLink({ suggest: isReviewing })

  useQueryErrorNotification({ error, description: 'Failed to load the directory accounts' })

  const baseRows = useMemo(() => buildAccessReviewRows(accounts, withPersonnel), [accounts, withPersonnel])
  const allRows = useMemo(() => withDecisions(baseRows, draft.decisions), [baseRows, draft.decisions])
  const includeInactive = scopeIncludesInactive(draft.includeInactive, withPersonnel)
  const rows = useMemo(() => rowsInScope(allRows, includeInactive), [allRows, includeInactive])
  const inactiveCount = useMemo(() => (withPersonnel ? allRows.filter((row) => !isActiveAccount(row)).length : 0), [allRows, withPersonnel])
  const { decidedCount, counts } = useMemo(() => ({ decidedCount: countDecided(rows), counts: countDecisions(rows.flatMap(({ decision }) => (decision ? [decision] : []))) }), [rows])
  const isAllDecided = rows.length > 0 && decidedCount === rows.length
  if (isReviewing && !isAllDecided) setIsReviewing(false)

  const loadAccounts = async () => {
    await sync.ensureNotRunning()
    return (await refetch({ throwOnError: true })).data ?? []
  }
  const actions = useAccessReviewActions({ review, directoryName, draft, loadAccounts, withPersonnel })
  const isSaving = actions.pendingAction !== null
  const isCompleteDisabled = isSaving || controlLink.isLoading || sync.isSyncing
  const startReviewing = () => {
    draft.commitNote()
    setIsReviewing(true)
  }
  const navGuard = useNavigationGuard({ enabled: canEditReview && (draft.isDirty || followUpEdit !== null || controlLink.isEdited) })

  const writtenSummary = draft.summaryEdit ?? (review.summary || null)
  const summary = writtenSummary ?? defaultAccessReviewSummary(directoryName, rows.length, counts)
  const followUp = followUpEdit ?? { assigneeID: review.reviewedByUser?.id ?? sessionReviewerUserId(session), due: defaultFollowUpDue(openedAt) }
  const completion = { writtenSummary, followUp, controlIDs: controlLink.controlIDs, subcontrolIDs: controlLink.subcontrolIDs }

  const description = [
    isPending
      ? 'Loading accounts'
      : isError && accounts.length === 0
        ? 'Accounts could not be loaded'
        : `${pluralizeWithCount(rows.length, 'account')}${sync.isFromIntegration ? ` from the ${directoryName} integration` : ''}`,
    !isPending && !includeInactive && inactiveCount > 0 ? `${pluralizeWithCount(inactiveCount, 'inactive account')} not included` : null,
    sync.lastSyncedAt ? `Last synced ${formatDateTime(sync.lastSyncedAt)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const hasLoadFailed = isError && accounts.length === 0
  const undecidedReason = hasLoadFailed
    ? 'The accounts could not be loaded.'
    : rows.length === 0
      ? inactiveCount > 0
        ? 'Every account is inactive. Turn off “Active accounts only” in Filter to review them.'
        : 'There are no accounts to review.'
      : `${pluralizeWithCount(rows.length - decidedCount, 'account')} still need a decision.`

  return (
    <div className="flex flex-col gap-6">
      <AccessReviewHeader review={review} canEdit={canEditReview} onUpdate={actions.updateFields}>
        {canEditReview && (
          <>
            <SaveButton
              type="button"
              variant="secondary"
              title="Save as Draft"
              disabled={isSaving || !draft.isDirty}
              isSaving={actions.pendingAction === 'draft'}
              onClick={() => void actions.saveDraft()}
            />
            {isReviewing ? (
              <DisabledReasonTooltip reason={sync.isSyncing ? 'The directory is syncing. Complete the review when it finishes.' : undefined}>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="secondary" disabled={isCompleteDisabled} loading={actions.pendingAction === 'complete'} onClick={() => void actions.complete('complete', completion)}>
                    Complete
                  </Button>
                  <Button
                    type="button"
                    icon={<CheckCheck size={16} />}
                    iconPosition="left"
                    disabled={isCompleteDisabled}
                    loading={actions.pendingAction === 'completeAndApprove'}
                    onClick={() => void actions.complete('completeAndApprove', completion)}
                  >
                    Complete and Approve
                  </Button>
                </div>
              </DisabledReasonTooltip>
            ) : (
              <DisabledReasonTooltip reason={isAllDecided || isPending ? undefined : undecidedReason}>
                <Button type="button" disabled={!isAllDecided || isSaving} onClick={startReviewing}>
                  Review
                </Button>
              </DisabledReasonTooltip>
            )}
          </>
        )}
      </AccessReviewHeader>

      <AccessReviewSourceCard directoryName={directoryName} sourceDefinitionID={accounts[0]?.sourceDefinitionID} description={description} sync={canEditReview ? sync : undefined} />

      {hasLoadFailed ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p>The accounts in this directory could not be loaded.</p>
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : isReviewing ? (
        <ReviewStep
          directoryName={directoryName}
          documentName={accessReviewFileName(directoryName, openedAt)}
          rows={rows}
          summary={summary}
          onSummaryChange={draft.setSummary}
          controlLink={controlLink}
          followUp={followUp}
          onFollowUpChange={setFollowUpEdit}
          onBack={() => setIsReviewing(false)}
        />
      ) : (
        <AccountsStep rows={rows} inactiveCount={inactiveCount} decidedCount={decidedCount} isLoading={isPending} canEdit={canEditReview && !isSaving} withPersonnel={withPersonnel} draft={draft} />
      )}

      <CancelDialog
        isOpen={navGuard.active}
        onConfirm={() => {
          draft.discard()
          navGuard.accept()
        }}
        onCancel={navGuard.reject}
      />
    </div>
  )
}
