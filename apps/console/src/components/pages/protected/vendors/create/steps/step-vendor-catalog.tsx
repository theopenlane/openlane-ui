'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Input } from '@repo/ui/input'
import { Button } from '@repo/ui/button'
import { Badge } from '@repo/ui/badge'
import InfiniteScroll from '@repo/ui/infinite-scroll'
import { type TPagination } from '@repo/ui/pagination-types'
import { useNotification } from '@/hooks/useNotification'
import { useAsyncCommandSearch } from '@/hooks/useAsyncCommandSearch'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { ENTITIES_CATALOG_PAGE_SIZE, useAdoptEntity, useAdoptedEntities, useEntitiesCatalogInfinite, type EntitiesCatalogNodeNonNull } from '@/lib/graphql-hooks/entity'
import { useEntityTypesWithFilter } from '@/lib/graphql-hooks/entity-type'
import { VendorLogo } from '@/components/pages/protected/scans/domain-scan/components/vendor-logo'
import { CATALOG_ORDER_BY, VENDOR_ENTITY_TYPE_NAME, buildCatalogWhere, mapAdoptedByCatalogId, pickVendorEntityTypeId } from './catalog-search'

const VENDORS_ROUTE = '/registry/vendors'

const INITIAL_PAGINATION: TPagination = { page: 1, pageSize: ENTITIES_CATALOG_PAGE_SIZE, query: { first: ENTITIES_CATALOG_PAGE_SIZE } }

const catalogLabel = (node: EntitiesCatalogNodeNonNull) => node.displayName || node.name || ''

const StepVendorCatalog: React.FC = () => {
  const router = useRouter()
  const { successNotification, errorNotification } = useNotification()
  const { searchText, setSearchText, debouncedTerm, getIsSearching } = useAsyncCommandSearch()
  const [pagination, setPagination] = useState<TPagination>(INITIAL_PAGINATION)
  const [adoptingId, setAdoptingId] = useState<string | null>(null)

  const where = useMemo(() => buildCatalogWhere(debouncedTerm), [debouncedTerm])
  const { catalogNodes, isFetching, isFetchingNextPage, isError, hasNextPage, fetchNextPage } = useEntitiesCatalogInfinite({ where, orderBy: CATALOG_ORDER_BY })

  const catalogIds = useMemo(() => catalogNodes.map((node) => node.id), [catalogNodes])
  const { data: adoptedData } = useAdoptedEntities(catalogIds)
  const adoptedById = useMemo(() => mapAdoptedByCatalogId(adoptedData?.entities.edges), [adoptedData])

  const { EntityTypes: vendorEntityTypes } = useEntityTypesWithFilter({ where: { nameEqualFold: VENDOR_ENTITY_TYPE_NAME } })
  const vendorEntityTypeId = useMemo(() => pickVendorEntityTypeId(vendorEntityTypes), [vendorEntityTypes])

  const { mutateAsync: adoptEntity, isPending: isAdopting } = useAdoptEntity()

  const isSearching = getIsSearching(isFetching && !isFetchingNextPage)

  const handleAdopt = async (node: EntitiesCatalogNodeNonNull) => {
    setAdoptingId(node.id)
    try {
      const result = await adoptEntity({ catalogId: node.id, input: vendorEntityTypeId ? { entityTypeID: vendorEntityTypeId } : undefined })
      successNotification({ title: 'Vendor added', description: `${catalogLabel(node)} is now in your registry.` })
      router.push(`${VENDORS_ROUTE}/${result.adoptEntity.entity.id}`)
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    } finally {
      setAdoptingId(null)
    }
  }

  const handlePaginationChange = (next: TPagination) => {
    setPagination(next)
    fetchNextPage()
  }

  const emptyMessage = debouncedTerm ? 'No vendors in the catalog match your search.' : 'The vendor catalog is empty.'

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Search the Openlane vendor catalog. Adding a vendor fills in its details for you. Choose Create Manually to enter the details yourself.</p>

      <Input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search by name or domain" icon={<Search size={16} />} iconPosition="left" autoFocus />

      {isError ? (
        <p className="text-sm text-red-500">The vendor catalog could not be loaded.</p>
      ) : isSearching && catalogNodes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{debouncedTerm ? 'Searching...' : 'Loading vendors...'}</p>
      ) : catalogNodes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <InfiniteScroll
          pagination={pagination}
          onPaginationChange={handlePaginationChange}
          paginationMeta={{ pageInfo: { hasNextPage }, isLoading: isFetchingNextPage }}
          pageSize={ENTITIES_CATALOG_PAGE_SIZE}
        >
          <ul className="space-y-2">
            {catalogNodes.map((node) => {
              const adoptedId = adoptedById.get(node.id)
              const label = catalogLabel(node)
              return (
                <li key={node.id} className="flex items-start gap-3 rounded-md border border-border p-3">
                  <VendorLogo name={label} logoUrl={node.logoRemoteURL ?? undefined} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{label}</p>
                    {node.domains && node.domains.length > 0 && <p className="truncate text-xs text-muted-foreground">{node.domains.join(', ')}</p>}
                    {node.description && <p className="line-clamp-2 text-sm text-muted-foreground">{node.description}</p>}
                  </div>
                  {adoptedId ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant="green">Added</Badge>
                      <Link href={`${VENDORS_ROUTE}/${adoptedId}`} className="text-sm text-primary underline">
                        View
                      </Link>
                    </div>
                  ) : (
                    <Button type="button" variant="secondary" className="shrink-0" onClick={() => handleAdopt(node)} disabled={isAdopting} loading={adoptingId === node.id}>
                      Add
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        </InfiniteScroll>
      )}
    </div>
  )
}

export default StepVendorCatalog
