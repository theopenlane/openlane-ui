'use client'

import { useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { type AccessRow, type AccessSelection } from '@/lib/oauth/consent-access'
import { AccessEditor } from './access-editor'
import { AccessSummary } from './access-summary'

type AccessSectionProps = {
  rows: AccessRow[]
  selection: AccessSelection
  disabled: boolean
  onChange: (selection: AccessSelection) => void
}

export const AccessSection: React.FC<AccessSectionProps> = ({ rows, selection, disabled, onChange }) => {
  const [isCustomizing, setIsCustomizing] = useState(false)

  return (
    <section className="flex flex-col gap-3" aria-label="Access">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Access</h2>
        <Button type="button" variant="outline" size="sm" aria-expanded={isCustomizing} onClick={() => setIsCustomizing((current) => !current)}>
          {isCustomizing ? 'Show summary' : 'Customize'}
        </Button>
      </div>
      {isCustomizing ? <AccessEditor rows={rows} selection={selection} disabled={disabled} onChange={onChange} /> : <AccessSummary rows={rows} selection={selection} />}
    </section>
  )
}
