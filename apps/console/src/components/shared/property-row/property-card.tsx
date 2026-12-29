import React from 'react'
import { Card, CardTitle } from '@theopenlane/ui/cardpanel'

export const PropertyList: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex flex-col gap-3 empty:hidden [&>:last-child]:border-b-0 [&>:last-child]:pb-0">{children}</div>
)

export const PropertyCard: React.FC<{ title?: string; children: React.ReactNode }> = ({ title = 'Properties', children }) => (
  <Card className="rounded-xl bg-card p-4 shadow-xs">
    <CardTitle as="h3" className="mb-4 p-0">
      {title}
    </CardTitle>
    <PropertyList>{children}</PropertyList>
  </Card>
)
