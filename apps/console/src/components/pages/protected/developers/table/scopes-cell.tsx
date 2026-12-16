'use client'

import { useState } from 'react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { parseScope } from '@/lib/oauth/scopes'
import { cn } from '@theopenlane/ui/lib/utils'

const DEFAULT_VISIBLE_SCOPES = 3
const TWO_COLUMN_THRESHOLD = 5
const SCOPE_ACTION_ORDER = ['read', 'write', 'delete']

const actionRank = (action: string) => {
  const index = SCOPE_ACTION_ORDER.indexOf(action)
  return index === -1 ? SCOPE_ACTION_ORDER.length : index
}

const sortScopeActions = (a: string, b: string) => actionRank(a) - actionRank(b) || a.localeCompare(b)

const groupScopes = (scopes: string[]) => {
  const grouped = new Map<string, string[]>()

  scopes.forEach((scope) => {
    const { object, verb } = parseScope(scope)
    grouped.set(object, [...(grouped.get(object) ?? []), verb])
  })

  return [...grouped]
}

type ScopesCellProps = {
  scopes: string[]
  visibleCount?: number
  renderNotice?: (closeDialog: () => void) => React.ReactNode
}

export const ScopesCell: React.FC<ScopesCellProps> = ({ scopes, visibleCount = DEFAULT_VISIBLE_SCOPES, renderNotice }) => {
  const [open, setOpen] = useState(false)
  const hiddenCount = scopes.length - visibleCount
  const groups = groupScopes(scopes)
  const useColumns = groups.length > TWO_COLUMN_THRESHOLD

  return (
    <>
      <div className="flex items-center gap-1">
        {scopes.slice(0, visibleCount).map((scope) => (
          <Badge key={scope} variant="primary" className="font-normal shrink-0">
            {scope}
          </Badge>
        ))}
        {hiddenCount > 0 && (
          <Button
            type="button"
            variant="transparent"
            size="sm"
            className="h-auto shrink-0 px-0 text-xs font-normal text-muted-foreground underline underline-offset-2"
            onClick={(event) => {
              event.stopPropagation()
              setOpen(true)
            }}
          >
            +{hiddenCount} more
          </Button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={useColumns ? 'max-w-4xl' : 'w-fit max-w-lg'}>
          <DialogHeader>
            <DialogTitle>Scopes ({scopes.length})</DialogTitle>
          </DialogHeader>
          {renderNotice?.(() => setOpen(false))}
          <dl className={cn('gap-x-16 overflow-auto pt-2 font-mono text-xs', useColumns && 'sm:columns-2')}>
            {groups.map(([resource, actions]) => (
              <div key={resource} className="flex break-inside-avoid justify-between gap-6 py-0.5">
                <dt className="whitespace-nowrap text-muted-foreground">{resource}</dt>
                <dd className="whitespace-nowrap text-foreground/70">{[...actions].sort(sortScopeActions).join(' · ')}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  )
}
