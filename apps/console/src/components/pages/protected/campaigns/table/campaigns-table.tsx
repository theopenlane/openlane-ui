'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { DataTable, type SortCondition } from '@theopenlane/ui/data-table'
import React, { useEffect, useMemo } from 'react'
import type { CampaignOrder, CampaignOrderField, CampaignWhereInput, OrderDirection } from '@repo/codegen/src/schema'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { getCampaignColumns } from '@/components/pages/protected/campaigns/table/columns'
import { CAMPAIGN_SORT_FIELDS } from '@/components/pages/protected/campaigns/table/table-config'
import { useCampaignsWithFilter } from '@/lib/graphql-hooks/campaign'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { type VisibilityState } from '@theopenlane/ui/table-types'

import { type TAccessRole, type TPermissionData } from '@/types/authz'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { useSession } from 'next-auth/react'
import { type Session } from 'next-auth'
import { useSelectColumnVisibility } from '@/components/shared/column-visibility-menu/use-select-column-visibility'

type TCampaignsTableProps = {
  onSortChange?: (next: SortCondition<CampaignOrderField>[]) => void
  pagination: TPagination
  onPaginationChange: (pagination: TPagination) => void
  whereFilter: CampaignWhereInput | null
  orderByFilter: CampaignOrder[] | CampaignOrder | undefined
  columnVisibility?: VisibilityState
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
  onHasCampaignsChange?: (hasCampaigns: boolean) => void
  selectedCampaigns: { id: string }[]
  setSelectedCampaigns: React.Dispatch<React.SetStateAction<{ id: string }[]>>
  canEdit: (accessRole: TAccessRole[] | undefined, session?: Session | null) => boolean
  permission: TPermissionData | undefined
  defaultSorting: { field: string; direction?: OrderDirection }[] | undefined
}

const CampaignsTable = ({
  onSortChange,
  pagination,
  onPaginationChange,
  whereFilter,
  orderByFilter,
  columnVisibility,
  setColumnVisibility,
  onHasCampaignsChange,
  selectedCampaigns,
  setSelectedCampaigns,
  canEdit,
  permission,
  defaultSorting,
}: TCampaignsTableProps) => {
  const { CampaignsNodes: campaigns, isLoading: fetching, data, isFetching, error } = useCampaignsWithFilter({ where: whereFilter, orderBy: orderByFilter, pagination, enabled: !!whereFilter })

  const { data: session } = useSession()

  const userIds = useMemo(() => {
    if (!campaigns) return []
    const ids = new Set<string>()
    campaigns.forEach((campaign) => {
      if (campaign.createdBy) ids.add(campaign.createdBy)
      if (campaign.updatedBy) ids.add(campaign.updatedBy)
    })
    return Array.from(ids)
  }, [campaigns])

  const hasCampaigns = useMemo(() => {
    return campaigns && campaigns.length > 0
  }, [campaigns])

  useEffect(() => {
    if (onHasCampaignsChange) {
      onHasCampaignsChange(hasCampaigns)
    }
  }, [hasCampaigns, onHasCampaignsChange])

  const effectiveColumnVisibility = useSelectColumnVisibility(columnVisibility, canEdit(permission?.roles, session))

  useQueryErrorNotification({ error, description: 'Failed to load campaigns' })

  const { userMap, tokenMap, isLoading: fetchingUsers } = useAuthorMaps(userIds)

  const columns = useMemo(() => getCampaignColumns({ userMap, tokenMap, selectedCampaigns, setSelectedCampaigns }), [userMap, tokenMap, selectedCampaigns, setSelectedCampaigns])

  return (
    <DataTable
      columns={columns}
      sortFields={CAMPAIGN_SORT_FIELDS}
      onSortChange={onSortChange}
      data={campaigns}
      loading={fetching || fetchingUsers}
      sorting={defaultSorting}
      rowHref={(campaign) => `/automation/campaigns/${campaign.id}`}
      pagination={pagination}
      onPaginationChange={onPaginationChange}
      paginationMeta={{
        totalCount: data?.campaigns.totalCount,
        pageInfo: data?.campaigns?.pageInfo,
        isLoading: isFetching,
      }}
      columnVisibility={effectiveColumnVisibility}
      setColumnVisibility={setColumnVisibility}
      tableKey={TableKeyEnum.CAMPAIGN}
      noDataMarkup={<TableEmptyState fallback="No campaigns found" />}
    />
  )
}

export default CampaignsTable
