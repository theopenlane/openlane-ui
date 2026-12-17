import { parseStringArray } from '@/lib/storage/org-persisted-store'
import { safeGetItem, safeSetItem } from '@/lib/storage/safe-local-storage'

const WHATS_NEW_SEEN_KEY = 'whats-new-seen'
const MAX_SEEN_GUIDS = 50

export const getSeenChangelogGuids = (): string[] => parseStringArray(safeGetItem(WHATS_NEW_SEEN_KEY) ?? '[]') ?? []

export const addSeenChangelogGuids = (guids: string[]): string[] => {
  const seen = [...new Set([...guids, ...getSeenChangelogGuids()])].slice(0, MAX_SEEN_GUIDS)
  safeSetItem(WHATS_NEW_SEEN_KEY, JSON.stringify(seen))
  return seen
}
