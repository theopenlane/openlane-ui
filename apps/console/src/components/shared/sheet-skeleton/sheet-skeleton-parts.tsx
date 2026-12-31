import React from 'react'
import { Card } from '@theopenlane/ui/cardpanel'
import { cn } from '@theopenlane/ui/lib/utils'
import Skeleton from '@/components/shared/skeleton/skeleton'

type BlockProps = {
  className?: string
}

export const times = (count: number, render: (index: number) => React.ReactNode) => Array.from({ length: count }, (_, index) => render(index))

export const SheetSkeletonRoot = ({ className, children }: React.PropsWithChildren<BlockProps>) => (
  <div role="status" aria-busy="true" aria-label="Loading details" className={cn('mt-4 flex flex-col gap-6', className)}>
    {children}
  </div>
)

export const Bar = ({ className }: BlockProps) => <Skeleton className={cn('h-4 w-full rounded-md', className)} />

export const FieldBlock = ({ className }: BlockProps) => (
  <div className={cn('flex flex-col gap-3', className)}>
    <Bar className="max-w-28" />
    <Bar className="h-3.5 max-w-44" />
  </div>
)

export const ParagraphBlock = ({ className }: BlockProps) => (
  <div className={cn('flex flex-col gap-2.5', className)}>
    <Bar />
    <Bar />
    <Bar className="max-w-2/3" />
  </div>
)

export const PropertyRowBlock = ({ className }: BlockProps) => (
  <div className={cn('flex items-center gap-4', className)}>
    <Skeleton className="size-4 shrink-0 rounded-md" />
    <Bar className="max-w-24" />
    <Bar className="ml-6 max-w-36" />
  </div>
)

export const CardBlock = ({ className, children }: React.PropsWithChildren<BlockProps>) => <Card className={cn('flex flex-col gap-6 p-6', className)}>{children}</Card>

export const FieldCardBlock = ({ fieldCount }: { fieldCount: number }) => (
  <CardBlock>
    <div className="flex flex-col gap-3">
      <Bar className="max-w-32" />
      <Bar className="h-3 max-w-64" />
    </div>
    <div className="grid grid-cols-2 gap-6">
      {times(fieldCount, (index) => (
        <FieldBlock key={index} />
      ))}
    </div>
  </CardBlock>
)

export const ColumnsBlock = ({ count }: { count: number }) => (
  <div className="grid auto-cols-fr grid-flow-col gap-6">
    {times(count, (index) => (
      <div key={index} className="flex flex-col gap-2.5">
        <Bar className="h-3 max-w-20" />
        <Bar className="max-w-24" />
      </div>
    ))}
  </div>
)

export const TableBlock = ({ rowCount }: { rowCount: number }) => (
  <div className="divide-y rounded-lg border">
    {times(rowCount, (index) => (
      <div key={index} className="grid grid-cols-4 gap-6 px-4 py-4">
        {times(4, (cell) => (
          <Bar key={cell} className="max-w-28" />
        ))}
      </div>
    ))}
  </div>
)

export const CommentBlock = () => (
  <div className="flex flex-col gap-4">
    <Bar className="max-w-28" />
    <div className="flex gap-3">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <Skeleton className="h-28 w-full rounded-lg" />
    </div>
  </div>
)
