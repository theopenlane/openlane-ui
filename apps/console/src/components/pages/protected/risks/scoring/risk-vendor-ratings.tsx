'use client'

import React from 'react'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { SeverityChip } from '@/components/shared/severity/severity-chip'
import { useRiskScoredVendors } from '@/lib/graphql-hooks/risk'
import { getObjectDisplayName } from '@/utils/object-display-name'
import { vendorRiskRatingLevel } from '@/lib/vendor-risk-rating'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { formatScoreValue, pluralizeWithCount } from '@/utils/strings'

type TRiskVendorRatingsProps = {
  riskId: string
}

export const RiskVendorRatings: React.FC<TRiskVendorRatingsProps> = ({ riskId }) => {
  const { vendors, totalCount } = useRiskScoredVendors(riskId)
  const openObjectSheet = useOpenObjectSheet()

  if (vendors.length === 0) {
    return null
  }

  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4" aria-label="Vendor risk rating">
      <h4 className="text-xs text-muted-foreground">Vendor risk rating</h4>
      <ul className="flex flex-col gap-2">
        {vendors.map((vendor) => (
          <li key={vendor.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">
              <ObjectSheetLink id={vendor.id} kind={ObjectAssociationNodeEnum.ENTITY} label={getObjectDisplayName(vendor)} onOpenSheet={openObjectSheet} />
            </span>
            {vendor.riskRating ? (
              <SeverityChip className="shrink-0" severity={vendor.riskRating} level={vendorRiskRatingLevel(vendor.riskRating)} suffix={`· ${formatScoreValue(vendor.riskScore ?? 0)}`} />
            ) : (
              <span className="shrink-0 tabular-nums">{formatScoreValue(vendor.riskScore ?? 0)}</span>
            )}
          </li>
        ))}
      </ul>
      {totalCount > vendors.length && (
        <p className="text-xs text-muted-foreground">
          Showing {vendors.length} of {pluralizeWithCount(totalCount, 'scored vendor')}.
        </p>
      )}
      <p className="text-xs text-muted-foreground">From this vendor&apos;s scoring assessment. Use it to inform likelihood.</p>
    </section>
  )
}
