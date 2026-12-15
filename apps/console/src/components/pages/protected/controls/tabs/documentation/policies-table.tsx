'use client'

import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { activatable } from '@theopenlane/ui/lib/a11y'
import React, { useMemo, useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { ViewPolicySheet } from '@/components/pages/protected/policies/view-policy-sheet'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { whereGenerator } from '@/components/shared/table-filter/where-generator'
import { withoutControlScopedFilters } from './documentation-filter-fields'
import { mapPoliciesFilterKey, usePoliciesFilters } from '@/components/pages/protected/policies/table/table-config'
import { SetControlAssociationDialog } from '@/components/pages/protected/controls/set-control-association-dialog'
import { useDocumentationPolicies } from '@/lib/graphql-hooks/documentation'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { InternalPolicyDocumentStatus, InternalPolicyOrderField, OrderDirection } from '@repo/codegen/src/schema'
import type { GetInternalPoliciesListQueryVariables, InternalPolicyWhereInput } from '@repo/codegen/src/schema'
import type { WhereCondition } from '@/types'
import type { TPagination } from '@theopenlane/ui/pagination-types'
import { mergeWhere, SearchFilterBar, AssociationSection, type AssociationRow } from '@/components/shared/crud-base/tabs/shared'
import { buildAssociationFilter, type EntityRef } from '@/components/pages/protected/controls/tabs/shared/documentation-shared'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { DocumentStatusBadge, DocumentStatusTooltips } from '@/components/shared/enum-mapper/policy-enum'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { Button } from '@theopenlane/ui/button'
import { Plus } from 'lucide-react'
import InheritedBadge from '@/components/shared/inherited-badge/inherited-badge'
import { formatTimeSince } from '@/utils/date'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'

type PoliciesTableProps = {
  controlId?: string
  subcontrolIds: string[]
  canEdit: boolean
  isSubcontrol?: boolean
  mappedControlRefs?: EntityRef[]
  mappedSubcontrolRefs?: EntityRef[]
}

const PoliciesTable: React.FC<PoliciesTableProps> = ({ controlId, subcontrolIds, canEdit, isSubcontrol = false, mappedControlRefs = [], mappedSubcontrolRefs = [] }) => {
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null)
  const associationFilter = useMemo(
    () => buildAssociationFilter(controlId, subcontrolIds, isSubcontrol ? [] : mappedControlRefs, isSubcontrol ? [] : mappedSubcontrolRefs),
    [controlId, subcontrolIds, isSubcontrol, mappedControlRefs, mappedSubcontrolRefs],
  )

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filters, setFilters] = useState<WhereCondition>({})
  const filterFields = usePoliciesFilters()
  const filteredFields = useMemo(() => withoutControlScopedFilters(filterFields), [filterFields])
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)

  const where = useMemo(() => {
    const base: InternalPolicyWhereInput = {
      nameContainsFold: debouncedSearch,
    }

    const result = whereGenerator<InternalPolicyWhereInput>(filters as InternalPolicyWhereInput, mapPoliciesFilterKey)

    const hasStatusCondition = (obj: InternalPolicyWhereInput): boolean => {
      if ('status' in obj || 'statusNEQ' in obj || 'statusIn' in obj || 'statusNotIn' in obj) return true
      if (Array.isArray(obj.and) && obj.and.some(hasStatusCondition)) return true
      if (Array.isArray(obj.or) && obj.or.some(hasStatusCondition)) return true
      return false
    }

    if (!hasStatusCondition(result)) {
      result.statusNotIn = [InternalPolicyDocumentStatus.ARCHIVED]
    }

    return mergeWhere<InternalPolicyWhereInput>([associationFilter as InternalPolicyWhereInput, base, result])
  }, [filters, debouncedSearch, associationFilter])

  const orderBy = useMemo<GetInternalPoliciesListQueryVariables['orderBy']>(() => [{ field: InternalPolicyOrderField.updated_at, direction: OrderDirection.DESC }], [])

  const { policies, paginationMeta, isLoading } = useDocumentationPolicies({
    where,
    orderBy,
    pagination,
    enabled: true,
  })

  const subcontrolIdSet = useMemo(() => new Set(subcontrolIds), [subcontrolIds])
  const mappedControlIdToRef = useMemo(() => new Map(mappedControlRefs.map((r) => [r.id, r])), [mappedControlRefs])
  const mappedSubcontrolIdToRef = useMemo(() => new Map(mappedSubcontrolRefs.map((r) => [r.id, r])), [mappedSubcontrolRefs])

  const inheritedFromMap = useMemo(() => {
    if (!controlId || isSubcontrol) return new Map<string, { refCode: string; href: string }[]>()
    const map = new Map<string, { refCode: string; href: string }[]>()
    for (const policy of policies) {
      const directlyLinked = policy.controls?.edges?.some((e) => e?.node?.id === controlId) ?? false
      if (directlyLinked) continue

      const sources: { refCode: string; href: string }[] = []

      for (const edge of policy.subcontrols?.edges ?? []) {
        const node = edge?.node
        if (!node?.id || !node?.refCode) continue
        if (subcontrolIdSet.has(node.id)) {
          sources.push({ refCode: node.refCode, href: `/controls/${controlId}/${node.id}` })
        } else {
          const ref = mappedSubcontrolIdToRef.get(node.id)
          if (ref) sources.push(ref)
        }
      }

      for (const edge of policy.controls?.edges ?? []) {
        const node = edge?.node
        if (!node?.id) continue
        const ref = mappedControlIdToRef.get(node.id)
        if (ref) sources.push(ref)
      }

      if (sources.length > 0) map.set(policy.id, sources)
    }
    return map
  }, [policies, controlId, isSubcontrol, subcontrolIdSet, mappedControlIdToRef, mappedSubcontrolIdToRef])

  const memberIds = useMemo(() => [...new Set(policies.map((policy) => policy.updatedBy).filter((id): id is string => typeof id === 'string' && id.length > 0))], [policies])

  const { userMap, tokenMap } = useAuthorMaps(memberIds)

  const columns = useMemo<ColumnDef<AssociationRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: () => <span className="whitespace-nowrap">Name</span>,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="text-hyperlink hover:underline whitespace-nowrap cursor-pointer" {...activatable(() => setSelectedPolicyId(row.original.id))}>
              {row.original.name}
            </span>
            {inheritedFromMap.has(row.original.id) && <InheritedBadge sources={inheritedFromMap.get(row.original.id) ?? []} />}
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: () => <span className="whitespace-nowrap">Status</span>,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {row.original.status && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DocumentStatusBadge status={row.original.status as InternalPolicyDocumentStatus} />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{DocumentStatusTooltips[row.original.status as InternalPolicyDocumentStatus]}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        ),
        size: 150,
        minSize: 150,
      },
      {
        accessorKey: 'approver',
        header: () => <span className="whitespace-nowrap">Approver</span>,
        cell: ({ row }) => <span className="truncate whitespace-nowrap">{row.original.approver?.displayName ?? '-'}</span>,
        size: 200,
        minSize: 200,
      },
      {
        accessorKey: 'updatedBy',
        header: () => <span className="whitespace-nowrap">Last Updated By</span>,
        cell: ({ row }) => <AuthorCell id={row.original.updatedBy} userMap={userMap} tokenMap={tokenMap} className="flex items-center gap-2 whitespace-nowrap" />,
        size: 200,
      },
      {
        accessorKey: 'updatedAt',
        header: () => <span className="whitespace-nowrap">Last Updated</span>,
        cell: ({ row }) => <span className="whitespace-nowrap">{formatTimeSince(row.original.updatedAt)}</span>,
        size: 140,
      },
    ],
    [userMap, tokenMap, inheritedFromMap],
  )

  const rows = useMemo(
    () =>
      policies.map((policy) => ({
        id: policy.id,
        name: policy.name,
        status: policy.status ?? null,
        approver: policy.approver ?? null,
        updatedBy: policy.updatedBy ?? null,
        updatedAt: policy.updatedAt,
        href: `/policies/${policy.id}/view`,
      })),
    [policies],
  )

  return (
    <>
      <TableEmptyStateProvider noun="policy" searchTerm={search} onSearchChange={setSearch}>
        <AssociationSection
          title="Internal Policies"
          rows={rows}
          columns={columns}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          onRowClick={(row) => setSelectedPolicyId(row.id)}
          searchBar={
            <SearchFilterBar
              placeholder="Search policies"
              isSearching={search !== debouncedSearch}
              searchValue={search}
              onSearchChange={setSearch}
              filterFields={filteredFields}
              onFilterChange={setFilters}
              actionButtons={
                canEdit ? (
                  <SetControlAssociationDialog
                    defaultSelectedObject={ObjectTypeObjects.INTERNAL_POLICY}
                    allowedObjectTypes={[ObjectTypeObjects.INTERNAL_POLICY]}
                    trigger={
                      <Button type="button" icon={<Plus size={16} />} iconPosition="left" variant="secondary" size="md" className="size-fit py-1.5 px-2">
                        Add Policy
                      </Button>
                    }
                  />
                ) : undefined
              }
            />
          }
        />
      </TableEmptyStateProvider>
      <ViewPolicySheet policyId={selectedPolicyId} onClose={() => setSelectedPolicyId(null)} />
    </>
  )
}

export default PoliciesTable
