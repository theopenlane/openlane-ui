'use client'

import React, { createContext, useCallback, useMemo, useRef } from 'react'
import { type UpdateVulnerabilityInput } from '@repo/codegen/src/schema'
import { ToastAction } from '@theopenlane/ui/toast'
import { useBulkUpdateFeedback } from '@/components/shared/crud-base/use-bulk-update-feedback'
import { useGatedAssetOptions } from '@/lib/graphql-hooks/asset'
import { useBulkEditVulnerability } from '@/lib/graphql-hooks/vulnerability'
import { type TSuccessProps, useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { pluralizeWithCount } from '@/utils/strings'
import { exposureAssetLabel } from '../../../../exposure/detail/exposure-asset-label'
import { type TExposureRow } from './exposure-model'
import { distinctSourceOwners, normalizeSourceOwner, sourceOwnerAssetWhere, suggestAssetForOwner, type TAssetSuggestion, type TSuggestedAsset } from './source-owner-asset-match'

const UNDO_TOAST_DURATION_MS = 10_000 // 10s

export type TExposureAssetLinks = {
  suggestionFor: (owner: string) => TAssetSuggestion | null
  isLinking: boolean
  link: (reportIds: string[], asset: TSuggestedAsset) => Promise<void>
}

export const ExposureAssetLinkContext = createContext<TExposureAssetLinks>({ suggestionFor: () => null, isLinking: false, link: async () => undefined })

export const useExposureAssetLinks = (rows: TExposureRow[], canEdit: boolean): TExposureAssetLinks => {
  const owners = useMemo(() => distinctSourceOwners(rows.filter((row) => !row.asset).map((row) => row.report.externalOwnerID)), [rows])
  const where = useMemo(() => sourceOwnerAssetWhere(owners), [owners])
  const enabled = canEdit && owners.length > 0
  const { options, isLoading, isTruncated } = useGatedAssetOptions(where, enabled)
  const { mutateAsync: bulkEdit, isPending: isLinking } = useBulkEditVulnerability()
  const { errorNotification } = useNotification()
  const { notifyBulkUpdate } = useBulkUpdateFeedback()
  const inFlightRef = useRef(false)

  const suggestions = useMemo(
    () => new Map(isLoading || isTruncated ? [] : owners.map((owner) => [normalizeSourceOwner(owner), suggestAssetForOwner(owner, options)])),
    [isLoading, isTruncated, owners, options],
  )
  const suggestionFor = useCallback((owner: string) => suggestions.get(normalizeSourceOwner(owner)) ?? null, [suggestions])

  const editAssets = useCallback(
    async (reportIds: string[], input: UpdateVulnerabilityInput, errorTitle: string, success: (updatedIds: string[]) => TSuccessProps) => {
      try {
        const { updateBulkVulnerability } = await bulkEdit({ ids: reportIds, input })
        notifyBulkUpdate({ requestedCount: reportIds.length, ...updateBulkVulnerability, singular: 'report', success: success(updateBulkVulnerability.updatedIDs ?? reportIds) })
      } catch (error) {
        errorNotification({ title: errorTitle, description: parseErrorMessage(error) })
      }
    },
    [bulkEdit, notifyBulkUpdate, errorNotification],
  )

  const link = useCallback(
    async (reportIds: string[], asset: TSuggestedAsset) => {
      if (inFlightRef.current) return
      inFlightRef.current = true
      const label = exposureAssetLabel(asset)
      await editAssets(reportIds, { addAssetIDs: [asset.id] }, 'Failed to link asset', (linkedIds) => ({
        title: `Linked to ${label}`,
        description: linkedIds.length > 1 ? `${pluralizeWithCount(linkedIds.length, 'report')} linked.` : undefined,
        duration: UNDO_TOAST_DURATION_MS,
        action: (
          <ToastAction
            altText={`Undo linking ${label}`}
            onClick={() => void editAssets(linkedIds, { removeAssetIDs: [asset.id] }, 'Failed to undo the asset link', () => ({ title: `Unlinked ${label}` }))}
          >
            Undo
          </ToastAction>
        ),
      }))
      inFlightRef.current = false
    },
    [editAssets],
  )

  return useMemo(() => ({ suggestionFor, isLinking, link }), [suggestionFor, isLinking, link])
}
