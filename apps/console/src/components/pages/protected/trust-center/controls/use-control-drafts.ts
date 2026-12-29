import { useCallback, useState } from 'react'
import { type TTrustCenterControlRow } from './trust-center-control-rows'

type TDrafts = ReadonlyMap<string, boolean>

const draftKeys = ({ key, trustCenterControlId }: TTrustCenterControlRow): string[] => (trustCenterControlId ? [trustCenterControlId, key] : [key])

const withoutRow = (drafts: TDrafts, row: TTrustCenterControlRow): Map<string, boolean> => {
  const next = new Map(drafts)
  draftKeys(row).forEach((key) => next.delete(key))
  return next
}

const withTarget = (drafts: TDrafts, row: TTrustCenterControlRow, shouldPublish: boolean): Map<string, boolean> => {
  const next = withoutRow(drafts, row)
  if (shouldPublish !== row.isPublished) next.set(draftKeys(row)[0], shouldPublish)
  return next
}

const isAddedIn = (drafts: TDrafts, row: TTrustCenterControlRow): boolean => {
  const draftKey = draftKeys(row).find((key) => drafts.has(key))
  return draftKey ? drafts.get(draftKey) === true : row.isPublished
}

export const useControlDrafts = () => {
  const [drafts, setDrafts] = useState<TDrafts>(() => new Map())

  const isAdded = useCallback((row: TTrustCenterControlRow) => isAddedIn(drafts, row), [drafts])
  const hasDraft = useCallback((row: TTrustCenterControlRow) => isAddedIn(drafts, row) !== row.isPublished, [drafts])
  const toggle = useCallback((row: TTrustCenterControlRow) => setDrafts((previous) => withTarget(previous, row, !isAddedIn(previous, row))), [])
  const setAdded = useCallback((rows: TTrustCenterControlRow[], added: boolean) => setDrafts((previous) => rows.reduce<TDrafts>((next, row) => withTarget(next, row, added), previous)), [])
  const discard = useCallback((rows: TTrustCenterControlRow[]) => setDrafts((previous) => rows.reduce<TDrafts>(withoutRow, previous)), [])

  return { hasDraft, isAdded, toggle, setAdded, discard }
}
