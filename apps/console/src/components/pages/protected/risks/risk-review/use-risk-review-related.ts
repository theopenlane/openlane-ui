import { useMemo } from 'react'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { buildFrameworkGroups, getLinkedControlCounts } from '@/components/shared/linked-controls/linked-control-groups'
import { useRiskLinkedControls } from '@/lib/graphql-hooks/risk'
import { useReviewFollowUps, type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { type TFollowUpDraft, type TFollowUpRow } from './risk-review-follow-ups-panel'
import { buildControlRows, sortFollowUps, type TRiskReviewRisk } from './risk-review-utils'

export const useRiskReviewControls = (risk: TRiskReviewRisk, review?: ReviewDetailNode) => {
  const { data, isPending, isError } = useRiskLinkedControls(review ? '' : risk.id, { includeArchived: false })

  return useMemo(() => {
    if (review) {
      const controls = getNodes(review.controls)
      const subcontrols = getNodes(review.subcontrols)
      return {
        rows: buildControlRows(controls, subcontrols),
        totalCount: review.controls.totalCount + review.subcontrols.totalCount,
        isLoading: false,
        isError: false,
        controlIDs: controls.map(({ id }) => id),
        subcontrolIDs: subcontrols.map(({ id }) => id),
      }
    }

    const source = data?.risk
    return {
      rows: source ? buildFrameworkGroups(source).flatMap(({ rows }) => rows) : [],
      totalCount: source ? getLinkedControlCounts(source).total : 0,
      isLoading: isPending,
      isError,
      controlIDs: getNodes(source?.controls).map(({ id }) => id),
      subcontrolIDs: getNodes(source?.subcontrols).map(({ id }) => id),
    }
  }, [review, data, isPending, isError])
}

export const useRiskReviewFollowUps = (review: ReviewDetailNode | undefined, staged: TFollowUpDraft[]) => {
  const { followUps, totalCount, isPending } = useReviewFollowUps(review?.id)

  return useMemo(() => {
    if (!review) {
      const rows: TFollowUpRow[] = staged.map((draft, index) => ({ key: `staged-${index}`, title: draft.title, assigneeName: draft.assigneeName, due: draft.due?.toISOString() }))
      return { rows, totalCount: rows.length, isLoading: false }
    }

    const rows: TFollowUpRow[] = sortFollowUps(followUps).map((task) => ({
      key: task.id,
      taskId: task.id,
      title: task.title,
      assigneeName: task.assignee?.displayName,
      due: task.due,
      status: task.status,
    }))
    return { rows, totalCount, isLoading: isPending }
  }, [review, staged, followUps, totalCount, isPending])
}
