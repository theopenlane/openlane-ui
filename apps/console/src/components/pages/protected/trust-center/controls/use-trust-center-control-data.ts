import { useMemo } from 'react'
import { useGetCatalogTrustCenterControls, useGetCustomTrustCenterControls, useGetPublicRepresentationControls, useGetTrustCenterControlLinks } from '@/lib/graphql-hooks/trust-center-control'
import { KNOWN_CONTROL_CATEGORIES } from '@/components/shared/control-category-icon-mapper/control-category-icon-mapper'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { buildTrustCenterControlRows, UNCATEGORIZED } from './trust-center-control-rows'

export const useTrustCenterControlData = () => {
  const catalogQuery = useGetCatalogTrustCenterControls()
  const customQuery = useGetCustomTrustCenterControls()
  const sourcesQuery = useGetPublicRepresentationControls()
  const linksQuery = useGetTrustCenterControlLinks()

  const controlsError = catalogQuery.error ?? customQuery.error
  useQueryErrorNotification({ error: controlsError, description: 'Failed to load trust center controls' })
  useQueryErrorNotification({ error: sourcesQuery.error ?? linksQuery.error, description: 'Failed to load public representations' })

  const { catalogRows, customRows, linkedSourceIds } = useMemo(
    () =>
      buildTrustCenterControlRows({
        catalog: catalogQuery.data ?? [],
        custom: customQuery.data ?? [],
        sources: linksQuery.data && sourcesQuery.data ? sourcesQuery.data : [],
        links: linksQuery.data ?? [],
      }),
    [catalogQuery.data, customQuery.data, sourcesQuery.data, linksQuery.data],
  )

  const categories = useMemo(() => {
    const used = [...catalogRows, ...customRows].map((row) => row.category).filter((category) => category !== UNCATEGORIZED)
    return [...new Set([...KNOWN_CONTROL_CATEGORIES, ...used])].sort((a, b) => a.localeCompare(b))
  }, [catalogRows, customRows])

  return {
    catalogRows,
    customRows,
    linkedSourceIds,
    categories,
    hasCompliance: sourcesQuery.hasAccess,
    isLoading: [catalogQuery, customQuery].some((query) => query.isPending || query.isPlaceholderData) || sourcesQuery.isLoading || linksQuery.isLoading,
    isError: !!controlsError,
    areLinksReady: !!linksQuery.data && !!sourcesQuery.data,
  }
}
