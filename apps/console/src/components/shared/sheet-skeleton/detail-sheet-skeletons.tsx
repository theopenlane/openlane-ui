import Skeleton from '@/components/shared/skeleton/skeleton'
import { Bar, CardBlock, ColumnsBlock, CommentBlock, FieldBlock, FieldCardBlock, ParagraphBlock, PropertyRowBlock, SheetSkeletonRoot, TableBlock, times } from './sheet-skeleton-parts'

export const FieldCardsSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <FieldBlock />
    <PropertyRowBlock />
    <FieldCardBlock fieldCount={4} />
    <FieldCardBlock fieldCount={6} />
  </SheetSkeletonRoot>
)

export const DocumentSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <div className="flex items-center gap-3">
      <Bar className="h-7 max-w-60" />
      <Skeleton className="h-6 w-24 rounded-full" />
    </div>
    <Bar className="max-w-20" />
    <TableBlock rowCount={3} />
    <Bar className="mt-4 h-7 max-w-40" />
    <ParagraphBlock />
    <Bar className="mt-4 h-7 max-w-32" />
    <ParagraphBlock />
  </SheetSkeletonRoot>
)

export const RiskSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <Bar className="h-9 max-w-80" />
    <div className="divide-y border-b">
      {times(5, (index) => (
        <PropertyRowBlock key={index} className="py-4" />
      ))}
    </div>
    <Bar className="h-5 max-w-24" />
    <ParagraphBlock />
    <CommentBlock />
  </SheetSkeletonRoot>
)

export const TaskSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <ParagraphBlock />
    <Skeleton className="h-8 w-40 rounded-md" />
    <div className="flex flex-col gap-5">
      {times(7, (index) => (
        <PropertyRowBlock key={index} />
      ))}
    </div>
    <CommentBlock />
  </SheetSkeletonRoot>
)

export const EvidenceSheetSkeleton = () => (
  <SheetSkeletonRoot className="mt-0 pr-4">
    <CardBlock>
      <Bar className="max-w-20" />
      <FieldBlock />
      <FieldBlock />
    </CardBlock>
    <CardBlock>
      <Bar className="max-w-32" />
      <TableBlock rowCount={2} />
    </CardBlock>
    <CardBlock>
      <Bar className="max-w-28" />
      <FieldBlock />
      <FieldBlock />
    </CardBlock>
  </SheetSkeletonRoot>
)

type SummarySheetSkeletonProps = {
  columnCount: number
}

export const SummarySheetSkeleton = ({ columnCount }: SummarySheetSkeletonProps) => (
  <SheetSkeletonRoot>
    <Bar className="max-w-20" />
    <CardBlock>
      <ColumnsBlock count={columnCount} />
      <Bar className="h-3 max-w-28" />
      <ParagraphBlock />
    </CardBlock>
  </SheetSkeletonRoot>
)

export const ScanSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <CardBlock>
      <ColumnsBlock count={3} />
      <ColumnsBlock count={3} />
    </CardBlock>
  </SheetSkeletonRoot>
)

export const VulnerabilitySheetSkeleton = () => (
  <SheetSkeletonRoot>
    <ColumnsBlock count={4} />
    <Bar className="h-5 max-w-20" />
    <CardBlock>
      <ColumnsBlock count={4} />
      <Bar className="max-w-48" />
    </CardBlock>
    <Bar className="h-5 max-w-28" />
    <TableBlock rowCount={5} />
    <CommentBlock />
  </SheetSkeletonRoot>
)

export const RemediationSheetSkeleton = () => (
  <SheetSkeletonRoot>
    <div className="flex gap-6">
      <Bar className="max-w-28" />
      <Bar className="max-w-64" />
    </div>
    <CardBlock>
      <Bar className="h-5 max-w-32" />
      <Bar className="max-w-80" />
    </CardBlock>
    <CardBlock>
      <Bar className="h-5 max-w-44" />
      <Bar className="max-w-96" />
    </CardBlock>
  </SheetSkeletonRoot>
)
