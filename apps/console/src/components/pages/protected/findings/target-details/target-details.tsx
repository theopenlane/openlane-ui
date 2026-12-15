'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@theopenlane/ui/cardpanel'
import { Tabs, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import { JsonFields } from '@/components/shared/json-fields/json-fields'
import { isOneOf } from '@/utils/type-guards'

export const CardSectionHeader: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({ title, description, action }) => (
  <div className="flex items-start justify-between gap-3">
    <div>
      <CardTitle className="p-0 text-base">{title}</CardTitle>
      <CardDescription className="p-0">{description}</CardDescription>
    </div>
    {action}
  </div>
)

const TARGET_DETAILS_VIEWS = ['fields', 'json'] as const
type TTargetDetailsView = (typeof TARGET_DETAILS_VIEWS)[number]
const isTargetDetailsView = isOneOf(TARGET_DETAILS_VIEWS)

const TargetDetailsHeader: React.FC<{ view: TTargetDetailsView; onViewChange: (view: TTargetDetailsView) => void }> = ({ view, onViewChange }) => (
  <CardSectionHeader
    title="Target Details"
    description="Resource context from the source system"
    action={
      <Tabs panelless variant="solid" value={view} onValueChange={(value) => isTargetDetailsView(value) && onViewChange(value)}>
        <TabsList className="w-fit">
          <TabsTrigger value="fields">Fields</TabsTrigger>
          <TabsTrigger value="json">JSON</TabsTrigger>
        </TabsList>
      </Tabs>
    }
  />
)

const TargetDetailsBody: React.FC<{ view: TTargetDetailsView; value: Record<string, unknown> }> = ({ view, value }) =>
  view === 'json' ? <pre className="text-xs overflow-auto max-h-120 bg-muted rounded p-3 whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre> : <JsonFields value={value} />

export const TargetDetailsSection: React.FC<{ value: Record<string, unknown> }> = ({ value }) => {
  const [view, setView] = useState<TTargetDetailsView>('fields')
  return (
    <div className="space-y-4">
      <TargetDetailsHeader view={view} onViewChange={setView} />
      <TargetDetailsBody view={view} value={value} />
    </div>
  )
}

export const TargetDetailsCard: React.FC<{ value: Record<string, unknown> }> = ({ value }) => {
  const [view, setView] = useState<TTargetDetailsView>('fields')
  return (
    <Card>
      <CardHeader className="pb-2">
        <TargetDetailsHeader view={view} onViewChange={setView} />
      </CardHeader>
      <CardContent>
        <TargetDetailsBody view={view} value={value} />
      </CardContent>
    </Card>
  )
}
