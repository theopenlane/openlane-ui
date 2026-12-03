import React from 'react'

type TLinkedControlsEmptyStateProps = {
  title: string
  description: string
  children?: React.ReactNode
}

export const LinkedControlsEmptyState: React.FC<TLinkedControlsEmptyStateProps> = ({ title, description, children }) => (
  <div className="@container overflow-hidden rounded-lg border border-dashed">
    <div className="flex border-b border-dashed px-4 py-2 text-xs font-medium uppercase text-muted-foreground" aria-hidden>
      <span className="w-40 shrink-0">Framework</span>
      <span className="hidden flex-1 @sm:block">Control</span>
    </div>
    <div className="bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[16px_16px] px-4 py-16">
      <div className="mx-auto flex max-w-md flex-col items-center gap-2 rounded-lg bg-secondary p-4 text-center">
        <p className="text-base font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
        {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
      </div>
    </div>
  </div>
)
