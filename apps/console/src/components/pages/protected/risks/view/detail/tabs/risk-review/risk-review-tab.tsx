'use client'

import React, { useState } from 'react'
import { useDebounce } from '@uidotdev/usehooks'
import { type VisibilityState } from '@repo/ui/table-types'
import { DataTable } from '@repo/ui/data-table'
import { TableKeyEnum } from '@repo/ui/table-key'
import { Button } from '@repo/ui/button'
import { Input } from '@repo/ui/input'
import { Clock, ClipboardCheck, CalendarClock, SearchIcon } from 'lucide-react'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@repo/ui/dropdown-menu'
import { type GetRiskByIdQuery, RiskFrequency, type UpdateRiskInput } from '@repo/codegen/src/schema'
import { enumToOptions } from '@/components/shared/enum-mapper/common-enum'
import { useReviewsWithFilter } from '@/lib/graphql-hooks/review'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import type { WhereCondition } from '@/types'
import { reviewerSearchWhere, mappedReviewColumns, DEFAULT_VISIBILITY, REVIEW_FILTER_FIELDS } from '@/components/pages/protected/reviews/common/risk-review-config'
import CreateReviewSheet from '@/components/pages/protected/reviews/common/create-review-sheet'
import ReviewDetailSheet from '@/components/pages/protected/reviews/common/review-detail-sheet'
import { riskLevelBanner } from '@/lib/risk-scoring'
import { RiskScoringSection } from '../../../../scoring/risk-scoring-section'
import { usePreferredRiskScore } from '../../../../scoring/preferred-risk-score'
import { useReviewHistoryColumns } from '@/components/pages/protected/reviews/hooks/use-review-history-columns'
import { Callout } from '@/components/shared/callout/callout'

interface RiskReviewTabProps {
  risk: GetRiskByIdQuery['risk']
  handleUpdateField: (input: UpdateRiskInput) => Promise<void>
  canEdit: boolean
  isEditing: boolean
}

const RiskReviewTab: React.FC<RiskReviewTabProps> = ({ risk, handleUpdateField, canEdit, isEditing }) => {
  const [now] = useState(() => Date.now())
  const [isCreateReviewOpen, setIsCreateReviewOpen] = useState(false)
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.RISK_REVIEWS, DEFAULT_VISIBILITY))
  const [filterWhere, setFilterWhere] = useState<WhereCondition | null>(null)

  const debouncedSearch = useDebounce(searchTerm, 300)
  const searchFields = debouncedSearch ? { or: [{ titleContainsFold: debouncedSearch }, { summaryContainsFold: debouncedSearch }, ...reviewerSearchWhere(debouncedSearch)] } : {}

  const { reviewsNodes, isLoading } = useReviewsWithFilter({
    where: { hasRisksWith: [{ id: risk.id }], ...filterWhere, ...searchFields },
    enabled: filterWhere !== null,
  })
  const reviewHistoryColumns = useReviewHistoryColumns(reviewsNodes)

  const isOverdue = risk.nextReviewDueAt && Date.parse(risk.nextReviewDueAt) < now
  const { level } = usePreferredRiskScore(risk)
  const levelBanner = riskLevelBanner(level, risk.status)

  return (
    <div className="space-y-6">
      {isOverdue && (
        <Callout variant="danger" icon={Clock} compact contentClassName="font-medium">
          Review overdue - immediate action required
        </Callout>
      )}

      {levelBanner && (
        <Callout variant={levelBanner.variant} compact contentClassName="font-medium">
          {levelBanner.text}
        </Callout>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Risk scoring</h3>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" icon={<CalendarClock size={16} />} iconPosition="left" disabled={!canEdit}>
                  Edit Frequency
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Review Frequency</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={risk.reviewFrequency ?? ''} onValueChange={(value) => handleUpdateField({ reviewFrequency: value as RiskFrequency })}>
                  {enumToOptions(RiskFrequency).map((option) => (
                    <DropdownMenuRadioItem key={option.value} value={option.value}>
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button type="button" icon={<ClipboardCheck size={16} />} iconPosition="left" disabled={!canEdit} onClick={() => setIsCreateReviewOpen(true)}>
              Review
            </Button>
          </div>
        </div>

        <RiskScoringSection risk={risk} canEdit={canEdit} isEditing={isEditing} handleUpdateField={handleUpdateField} />
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Review History</h3>
        <div className="flex items-center gap-2 mb-3">
          <Input icon={<SearchIcon size={16} />} placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.currentTarget.value)} variant="searchTable" />
          <div className="grow flex flex-row items-center gap-2 justify-end">
            <ColumnVisibilityMenu mappedColumns={mappedReviewColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.RISK_REVIEWS} />
            <TableFilter filterFields={REVIEW_FILTER_FIELDS} onFilterChange={setFilterWhere} pageKey={TableKeyEnum.RISK_REVIEWS} />
          </div>
        </div>
        <DataTable
          columns={reviewHistoryColumns}
          data={reviewsNodes}
          loading={isLoading}
          tableKey={TableKeyEnum.RISK_REVIEWS}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          noResultsText="No review history available."
          onRowClick={(row) => setSelectedReviewId(row.id)}
        />
      </div>

      {isCreateReviewOpen && <CreateReviewSheet riskId={risk.id} onClose={() => setIsCreateReviewOpen(false)} />}
      {selectedReviewId && <ReviewDetailSheet reviewId={selectedReviewId} onClose={() => setSelectedReviewId(null)} />}
    </div>
  )
}

export default RiskReviewTab
