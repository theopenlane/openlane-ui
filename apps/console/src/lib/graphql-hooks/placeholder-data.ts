import { type QueryKey } from '@tanstack/react-query'

export const keepPreviousForSameEntity =
  (entityId: string) =>
  <T>(previous: T | undefined, previousQuery?: { queryKey: QueryKey }): T | undefined =>
    previousQuery?.queryKey.includes(entityId) ? previous : undefined
