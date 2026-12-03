'use client'

import { useMemo } from 'react'
import { useAsset, useUpdateAsset, useDeleteAsset, useAssetsWithFilter } from '@/lib/graphql-hooks/asset'
import { type AssetQuery, type UpdateAssetInput } from '@repo/codegen/src/schema'
import type { MergeConfig, MergeFieldOverrides } from '../types'
import { ASSET_DATA_CLASSIFICATION_ENUM, ASSET_SUBTYPE_ENUM, GLOBAL_ENUM_FIELD } from '@/lib/graphql-hooks/custom-type-enum'

type Asset = NonNullable<AssetQuery['asset']>

const fieldOverrides: MergeFieldOverrides<Asset> = {
  description: { label: 'Description', type: 'longText' },
  accessModelName: { label: 'Access model', type: 'customEnum', customEnum: { field: GLOBAL_ENUM_FIELD.accessModel } },
  assetDataClassificationName: { label: 'Data classification', type: 'customEnum', customEnum: ASSET_DATA_CLASSIFICATION_ENUM },
  assetSubtypeName: { label: 'Subtype', type: 'customEnum', customEnum: ASSET_SUBTYPE_ENUM },
  criticalityName: { label: 'Criticality', type: 'customEnum', customEnum: { field: GLOBAL_ENUM_FIELD.criticality } },
  encryptionStatusName: { label: 'Encryption status', type: 'customEnum', customEnum: { field: GLOBAL_ENUM_FIELD.encryptionStatus } },
  securityTierName: { label: 'Security tier', type: 'customEnum', customEnum: { field: GLOBAL_ENUM_FIELD.securityTier } },
  cpe: { label: 'CPE', type: 'text' },
  containsPii: { label: 'Contains PII', type: 'boolean' },
}

const excludeFields = ['internalOwner', 'internalOwnerGroup', 'internalOwnerUser'] as const satisfies ReadonlyArray<Extract<keyof Asset, string>>

const schemaExcludeFields = [
  'accessModelID',
  'assetDataClassificationID',
  'assetSubtypeID',
  'criticalityID',
  'encryptionStatusID',
  'securityTierID',
  'internalOwnerGroupID',
  'internalOwnerUserID',
  'sourcePlatformID',
] as const

export const getAssetLabel = (record: Pick<Asset, 'id' | 'name' | 'displayName'>) => record.displayName || record.name || record.id

const useFetchAsset = (id: string | null) => {
  const { data, isLoading, error } = useAsset(id ?? undefined)
  return { data: (data?.asset ?? null) as Asset | null, isLoading, error }
}

const useUpdateAssetMutation = () => {
  const base = useUpdateAsset()
  return {
    isPending: base.isPending,
    mutateAsync: async ({ id, input }: { id: string; input: UpdateAssetInput }) => base.mutateAsync({ updateAssetId: id, input }),
  }
}

const useDeleteAssetMutation = () => {
  const base = useDeleteAsset()
  return {
    isPending: base.isPending,
    mutateAsync: async (id: string) => base.mutateAsync({ deleteAssetId: id }),
  }
}

const useSearchAssets = (search: string, excludeId: string) => {
  const where = useMemo(() => {
    const base: Record<string, unknown> = { idNEQ: excludeId }
    const term = search.trim()
    if (term) {
      base.or = [{ nameContainsFold: term }, { displayNameContainsFold: term }, { identifierContainsFold: term }]
    }
    return base
  }, [search, excludeId])

  const { assetsNodes, isFetching } = useAssetsWithFilter({
    where: where as Parameters<typeof useAssetsWithFilter>[0]['where'],
    pagination: { query: { first: 10 }, page: 1, pageSize: 10 },
  })

  const options = useMemo(
    () =>
      assetsNodes.map((n) => ({
        id: n.id,
        label: getAssetLabel(n),
        sublabel: n.identifier ?? undefined,
      })),
    [assetsNodes],
  )

  return { options, isFetching }
}

export const assetMergeConfig: MergeConfig<Asset, UpdateAssetInput, 'Asset'> = {
  entityType: 'Asset',
  labelSingular: 'asset',
  labelPlural: 'assets',
  fieldOverrides,
  excludeFields,
  schemaExcludeFields,
  useFetchRecord: useFetchAsset,
  useUpdate: useUpdateAssetMutation,
  useDelete: useDeleteAssetMutation,
  useSearchRecords: useSearchAssets,
  toUpdateInput: (resolved) => ({ ...resolved }) as UpdateAssetInput,
  invalidateKeys: [['assets']],
  getDisplayName: getAssetLabel,
}
