'use client'

import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { type VisibilityState } from '@repo/ui/table-types'
import { DataTable } from '@repo/ui/data-table'
import { TableKeyEnum } from '@repo/ui/table-key'
import { Card, CardContent } from '@repo/ui/cardpanel'
import { Button } from '@repo/ui/button'
import { Input } from '@repo/ui/input'
import { Clock, ClipboardCheck, CalendarClock, SearchIcon } from 'lucide-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@repo/ui/dropdown-menu'
import { EntityFrequency, type EntityQuery, type UpdateEntityInput } from '@repo/codegen/src/schema'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { riskRatingFromScore, vendorRiskRatingLevel, vendorRiskScoreInput, withRiskRating } from '@/lib/vendor-risk-rating'
import { useVendorRiskThresholds } from '@/lib/graphql-hooks/vendor-scoring-config'
import { SeverityChip } from '@/components/shared/severity/severity-chip'
import { ReadOnlyField } from '@/components/shared/read-only-field/read-only-field'
import { useReviewsWithFilter } from '@/lib/graphql-hooks/review'
import { SelectField } from '@/components/shared/crud-base/form-fields/select-field'
import { TextField } from '@/components/shared/crud-base/form-fields/text-field'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import type { WhereCondition } from '@/types'
import { reviewerSearchWhere, isHighRiskTier, mappedReviewColumns, DEFAULT_VISIBILITY, REVIEW_FILTER_FIELDS, TIER_OPTIONS } from '@/components/pages/protected/reviews/common/risk-review-config'
import VendorReviewSheet from './vendor-review/vendor-review-sheet'
import { useHasRecentReview } from '@/components/pages/protected/reviews/hooks/use-has-recent-review'
import { useReviewHistoryColumns } from '@/components/pages/protected/reviews/hooks/use-review-history-columns'
import { Callout } from '@/components/shared/callout/callout'
import { RiskScoringPanel } from './risk-scoring/risk-scoring-panel'
import { vendorDisplayName } from '@/lib/graphql-hooks/entity'
import { getVendorLogoUrl } from '@/lib/vendor-logo'

interface RiskReviewTabProps {
  vendor: EntityQuery['entity']
  handleUpdateField: (input: UpdateEntityInput) => Promise<void>
  canEdit: boolean
  isEditing: boolean
}

const RiskReviewTab: React.FC<RiskReviewTabProps> = ({ vendor, handleUpdateField, canEdit, isEditing }) => {
  const [now] = useState(() => Date.now())
  const [isCreateReviewOpen, setIsCreateReviewOpen] = useState(false)
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null)
  const [internalEditing, setInternalEditing] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.VENDOR_REVIEWS, { ...DEFAULT_VISIBILITY, summary: false }))
  const [filterWhere, setFilterWhere] = useState<WhereCondition | null>(null)

  const debouncedSearch = useDebounce(searchTerm, 300)
  const searchFields = debouncedSearch ? { or: [{ titleContainsFold: debouncedSearch }, ...reviewerSearchWhere(debouncedSearch)] } : {}

  const { reviewsNodes, isLoading } = useReviewsWithFilter({
    where: { hasEntitiesWith: [{ id: vendor.id }], ...filterWhere, ...searchFields },
    enabled: filterWhere !== null,
  })
  const reviewHistoryColumns = useReviewHistoryColumns(reviewsNodes, 'vendor')

  const isHighRisk = isHighRiskTier(vendor.tier)
  const { hasRecentReview, isLoading: isRecentReviewLoading } = useHasRecentReview({
    entityId: vendor.id,
    lastReviewedAt: vendor.lastReviewedAt,
    reviewFrequency: vendor.reviewFrequency,
    enabled: isHighRisk,
  })

  const isOverdue = vendor.nextReviewAt && Date.parse(vendor.nextReviewAt) < now
  const showHighRiskWarning = isHighRisk && !isRecentReviewLoading && !hasRecentReview

  const sharedFieldProps = {
    isEditing,
    isEditAllowed: canEdit,
    isCreate: false,
    data: vendor,
    internalEditing,
    setInternalEditing,
    handleUpdate: handleUpdateField,
  }

  const riskThresholds = useVendorRiskThresholds()

  const riskScoreFieldProps = {
    ...sharedFieldProps,
    handleUpdate: async (input: UpdateEntityInput) => {
      if ('riskScore' in input && input.riskScore !== undefined) {
        return handleUpdateField(withRiskRating(vendorRiskScoreInput(input.riskScore), riskThresholds))
      }
      return handleUpdateField(input)
    },
  }

  const riskRating = vendor.riskRating || riskRatingFromScore(vendor.riskScore, riskThresholds) || null

  return (
    <div className="space-y-6">
      {isOverdue && (
        <Callout variant="danger" icon={Clock} compact contentClassName="font-medium">
          Review overdue - immediate action required
        </Callout>
      )}

      {showHighRiskWarning && (
        <Callout variant="danger" compact contentClassName="font-medium">
          High risk vendor - immediate action required
        </Callout>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Risk summary</h3>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" icon={<CalendarClock size={16} />} iconPosition="left" disabled={!canEdit}>
                  Edit Frequency
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Review Frequency</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={vendor.reviewFrequency ?? ''} onValueChange={(value) => handleUpdateField({ reviewFrequency: value as EntityFrequency })}>
                  {enumToOptions(EntityFrequency).map((option) => (
                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button icon={<ClipboardCheck size={16} />} iconPosition="left" disabled={!canEdit} onClick={() => setIsCreateReviewOpen(true)}>
              Review
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <SelectField name="tier" label="Risk Tier" options={TIER_OPTIONS} {...sharedFieldProps} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <TextField name="riskScore" label="Risk Score" type="number" {...riskScoreFieldProps} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <ReadOnlyField label="Risk Rating">{riskRating ? <SeverityChip severity={riskRating} level={vendorRiskRatingLevel(riskRating)} /> : null}</ReadOnlyField>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <TextField name="renewalRisk" label="Renewal Risk Rating" {...sharedFieldProps} />
            </CardContent>
          </Card>
        </div>
      </div>

      <RiskScoringPanel
        vendorId={vendor.id}
        vendorName={vendorDisplayName(vendor)}
        vendorLogoUrl={getVendorLogoUrl(vendor.logoFile)}
        vendorRiskScore={vendor.riskScore}
        vendorRiskRating={vendor.riskRating}
        canEdit={canEdit}
        onViewReview={(review) => setSelectedReviewId(review.id)}
      />

      <div>
        <h3 className="text-lg font-semibold mb-4">Review History</h3>
        <TableEmptyStateProvider noun="review" searchTerm={searchTerm} onSearchChange={setSearchTerm}>
          <div className="flex items-center gap-2 mb-3">
            <Input icon={<SearchIcon size={16} />} placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.currentTarget.value)} variant="searchTable" />
            <div className="grow flex flex-row items-center gap-2 justify-end">
              <ColumnVisibilityMenu mappedColumns={mappedReviewColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.VENDOR_REVIEWS} />
              <TableFilter filterFields={REVIEW_FILTER_FIELDS} onFilterChange={setFilterWhere} pageKey={TableKeyEnum.VENDOR_REVIEWS} />
            </div>
          </div>
          <DataTable
            columns={reviewHistoryColumns}
            data={reviewsNodes}
            loading={isLoading}
            tableKey={TableKeyEnum.VENDOR_REVIEWS}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            onRowClick={(row) => setSelectedReviewId(row.id)}
            noDataMarkup={<TableEmptyState fallback="No review history available." />}
          />
        </TableEmptyStateProvider>
      </div>

      {isCreateReviewOpen && <VendorReviewSheet vendor={vendor} canEditVendor={canEdit} onClose={() => setIsCreateReviewOpen(false)} />}
      {selectedReviewId && <VendorReviewSheet key={selectedReviewId} vendor={vendor} reviewId={selectedReviewId} canEditVendor={canEdit} onClose={() => setSelectedReviewId(null)} />}
    </div>
  )
}

export default RiskReviewTab
