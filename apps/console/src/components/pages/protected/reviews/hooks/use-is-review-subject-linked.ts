import { useGetReviewAssociations, useReview } from '@/lib/graphql-hooks/review'
import { getEdgeNodes } from '@/components/shared/object-association/utils'

export type TReviewSubject = { kind: 'risk' | 'vendor' | 'control'; id: string }

type TConnection<TNode> = { totalCount: number; edges?: ({ node?: TNode | null } | null)[] | null } | null | undefined

const completeNodes = <TNode>(connection: TConnection<TNode>): TNode[] | undefined => {
  const nodes = getEdgeNodes(connection?.edges)
  return connection && nodes.length >= connection.totalCount ? nodes : undefined
}

const linkedControlIds = (review: ReturnType<typeof useReview>['data']): string[] | undefined => {
  const controls = completeNodes(review?.review?.controls)
  const subcontrols = completeNodes(review?.review?.subcontrols)
  return controls && subcontrols ? [...controls.map((control) => control.id), ...subcontrols.map((subcontrol) => subcontrol.controlID)] : undefined
}

export const useIsReviewSubjectLinked = (reviewId: string | null, subject: TReviewSubject | undefined, enabled: boolean): boolean => {
  const checkId = enabled && subject && reviewId ? reviewId : undefined
  const associations = useGetReviewAssociations(subject?.kind !== 'control' ? checkId : undefined)
  const detail = useReview(subject?.kind === 'control' ? checkId : undefined)

  if (!checkId || !subject) {
    return true
  }

  const associatedReview = associations.isPlaceholderData ? undefined : associations.data?.review
  const linkedIds =
    subject.kind === 'control'
      ? detail.isPlaceholderData
        ? undefined
        : linkedControlIds(detail.data)
      : subject.kind === 'risk'
        ? completeNodes(associatedReview?.risks)?.map((risk) => risk.id)
        : completeNodes(associatedReview?.entities)?.map((entity) => entity.id)

  return !linkedIds || linkedIds.includes(subject.id)
}
