'use client'

import React, { useMemo } from 'react'
import { TabsContent } from '@repo/ui/tabs'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import DetailTabs from '@/components/shared/detail-tabs/detail-tabs'
import { type TDetailTab, useDetailTabs } from '@/components/shared/detail-tabs/use-detail-tabs'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { LinkedControlImplementationsCard } from '@/components/pages/protected/control-implementations/linked-control-implementations-card'
import { usePlatformControlImplementations } from '@/lib/graphql-hooks/control-implementation'
import { type PlatformLinkedAsset, type PlatformLinkedVendor, useUpdatePlatform } from '@/lib/graphql-hooks/platform'
import { useHasObjectType } from '@/lib/subscription-plan/hooks/use-module-access'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import PlatformAssetsTable from './platform-assets-table'
import PlatformVendorsTable from './platform-vendors-table'

type TPlatformTab = 'assets' | 'vendors' | 'control-implementations'

const TABS: readonly TDetailTab<TPlatformTab>[] = [
  { value: 'assets', label: 'Assets' },
  { value: 'vendors', label: 'Vendors' },
  { value: 'control-implementations', label: 'Control Implementations' },
]

const NO_CONTROL_IMPLEMENTATIONS_TAB: ReadonlySet<TPlatformTab> = new Set(['control-implementations'])

type TPlatformLinkedTabsProps = {
  platformId: string
  canEdit: boolean
  inScopeAssets: PlatformLinkedAsset[]
  outOfScopeAssets: PlatformLinkedAsset[]
  isAssetsPending: boolean
  inScopeVendors: PlatformLinkedVendor[]
  outOfScopeVendors: PlatformLinkedVendor[]
  isVendorsPending: boolean
}

const PlatformLinkedTabs: React.FC<TPlatformLinkedTabsProps> = ({ platformId, canEdit, inScopeAssets, outOfScopeAssets, isAssetsPending, inScopeVendors, outOfScopeVendors, isVendorsPending }) => {
  const hasControlImplementations = useHasObjectType(ObjectTypes.CONTROL_IMPLEMENTATION)
  const tabs = useDetailTabs<TPlatformTab>({
    page: 'platform',
    tabs: TABS,
    defaultTab: 'assets',
    unavailableTabs: hasControlImplementations ? undefined : NO_CONTROL_IMPLEMENTATIONS_TAB,
  })
  const { data: controlImplementations, isPending: isControlImplementationsPending, error } = usePlatformControlImplementations(platformId)
  const { mutateAsync: updatePlatform } = useUpdatePlatform()

  useQueryErrorNotification({ error, description: 'Failed to load the control implementations linked to this platform' })

  const counts = useMemo<Partial<Record<TPlatformTab, number>>>(
    () => ({
      assets: isAssetsPending ? undefined : inScopeAssets.length + outOfScopeAssets.length,
      vendors: isVendorsPending ? undefined : inScopeVendors.length + outOfScopeVendors.length,
      'control-implementations': controlImplementations?.totalCount,
    }),
    [isAssetsPending, inScopeAssets, outOfScopeAssets, isVendorsPending, inScopeVendors, outOfScopeVendors, controlImplementations],
  )

  return (
    <DetailTabs state={tabs} counts={counts}>
      <TabsContent value="assets">{isAssetsPending ? <Skeleton width="100%" height="8rem" /> : <PlatformAssetsTable inScopeAssets={inScopeAssets} outOfScopeAssets={outOfScopeAssets} />}</TabsContent>
      <TabsContent value="vendors">
        {isVendorsPending ? <Skeleton width="100%" height="8rem" /> : <PlatformVendorsTable inScopeVendors={inScopeVendors} outOfScopeVendors={outOfScopeVendors} />}
      </TabsContent>
      <TabsContent value="control-implementations">
        <LinkedControlImplementationsCard
          parentLabel="Platform"
          invalidateQueryKey="platforms"
          connection={controlImplementations}
          isPending={isControlImplementationsPending}
          error={error}
          canEdit={canEdit}
          onUpdate={(input) => updatePlatform({ updatePlatformId: platformId, input })}
          showHeading={false}
        />
      </TabsContent>
    </DetailTabs>
  )
}

export default PlatformLinkedTabs
