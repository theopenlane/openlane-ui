import { useQuery } from '@tanstack/react-query'
import type { ChangelogEntry, ChangelogResponse } from '@/types/changelog'

const fetchChangelogEntries = async (): Promise<ChangelogEntry[]> => {
  const response = await fetch('/api/changelog')
  if (!response.ok) throw new Error('Failed to load the changelog')

  const { entries }: ChangelogResponse = await response.json()
  return entries
}

export const useChangelogEntries = () =>
  useQuery({
    queryKey: ['changelog-entries'],
    queryFn: fetchChangelogEntries,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  })
