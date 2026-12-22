import { useCallback, useMemo, useState } from 'react'
import { type ReviewDetailNode } from '@/lib/graphql-hooks/review'
import { accessReviewIncludesInactive } from '@/components/pages/protected/reviews/common/access-review-target'
import { mergeDecisions, parseDecisions, type TAccessDecision, type TAccessDecisionEdits, type TAccessDecisionEntry } from './access-review-decisions'
import { type TAccessReviewRow } from './access-review-accounts'

type TDecideTarget = Pick<TAccessReviewRow, 'id' | 'key' | 'name' | 'decision' | 'account'>

export type TOpenNote = { rowId: string; key: string; name: string; externalID: string; decision: TAccessDecision; notes: string; previous?: TAccessDecisionEntry }

const carriedNotes = (previous: TAccessDecisionEntry | undefined, decision: TAccessDecision) =>
  previous && (previous.decision === decision || (previous.decision !== 'CHANGE' && decision !== 'CHANGE')) ? previous.notes : ''

const withOpenNote = (edits: TAccessDecisionEdits, note: TOpenNote | null): TAccessDecisionEdits => {
  if (!note) return edits
  const { key, name, externalID, decision, previous } = note
  const notes = note.notes.trim()
  const isUnchanged = previous?.decision === decision && previous.notes === notes
  return isUnchanged || (decision === 'CHANGE' && !notes) ? edits : { ...edits, [key]: { decision, notes, name, externalID } }
}

export const useAccessReviewDraft = (review: ReviewDetailNode) => {
  const [committedEdits, setCommittedEdits] = useState<TAccessDecisionEdits>({})
  const [openNote, setOpenNote] = useState<TOpenNote | null>(null)
  const [summaryEdit, setSummaryEdit] = useState<string | null>(null)
  const [includeInactiveEdit, setIncludeInactiveEdit] = useState<boolean | null>(null)

  const stored = useMemo(() => parseDecisions(review.metadata), [review.metadata])
  const storedIncludeInactive = accessReviewIncludesInactive(review.metadata)
  const includeInactive = includeInactiveEdit ?? storedIncludeInactive
  const edits = useMemo(() => withOpenNote(committedEdits, openNote), [committedEdits, openNote])
  const decisions = useMemo(() => mergeDecisions(stored, edits), [stored, edits])

  const commitNote = useCallback(() => {
    setCommittedEdits(edits)
    setOpenNote(null)
  }, [edits])

  const cancelNote = useCallback(() => setOpenNote(null), [])

  const startNote = useCallback(
    ({ id, key, name, account, decision: previous }: TDecideTarget, decision: TAccessDecision) => {
      setCommittedEdits(edits)
      setOpenNote({ rowId: id, key, name, externalID: account.externalID, decision, notes: carriedNotes(previous, decision), previous })
    },
    [edits],
  )

  const setNote = useCallback((notes: string) => setOpenNote((current) => (current ? { ...current, notes } : current)), [])

  const decide = useCallback(
    (targets: TDecideTarget[], decision: TAccessDecision, notes?: string) => {
      const entries = targets.map(({ key, name, account, decision: previous }) => [key, { decision, notes: notes ?? carriedNotes(previous, decision), name, externalID: account.externalID }] as const)
      setCommittedEdits({ ...edits, ...Object.fromEntries(entries) })
      setOpenNote(null)
    },
    [edits],
  )

  const clearDecision = useCallback(
    ({ key }: TDecideTarget) => {
      setCommittedEdits({ ...edits, [key]: null })
      setOpenNote(null)
    },
    [edits],
  )

  const settleSaved = useCallback((saved: TAccessDecisionEdits, savedSummary: string | null, savedIncludeInactive: boolean | null) => {
    setCommittedEdits((current) => Object.fromEntries(Object.entries(current).filter(([key, entry]) => saved[key] !== entry)))
    setSummaryEdit((current) => (current === savedSummary && savedSummary?.trim() ? null : current))
    setIncludeInactiveEdit((current) => (current === savedIncludeInactive ? null : current))
  }, [])

  const discard = useCallback(() => {
    setCommittedEdits({})
    setOpenNote(null)
    setSummaryEdit(null)
    setIncludeInactiveEdit(null)
  }, [])

  const hasEdits = Object.keys(edits).length > 0
  const hasSummaryEdit = summaryEdit !== null && summaryEdit.trim() !== (review.summary ?? '').trim()

  return {
    edits,
    decisions,
    openNote,
    summaryEdit,
    includeInactive,
    includeInactiveEdit,
    hasEdits,
    isDirty: hasEdits || hasSummaryEdit || includeInactiveEdit !== null,
    decide,
    clearDecision,
    startNote,
    setNote,
    commitNote,
    cancelNote,
    setSummary: setSummaryEdit,
    setIncludeInactive: (value: boolean) => setIncludeInactiveEdit(value === storedIncludeInactive ? null : value),
    settleSaved,
    discard,
  }
}

export type TAccessReviewDraft = ReturnType<typeof useAccessReviewDraft>
