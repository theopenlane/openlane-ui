'use client'

import React from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@radix-ui/react-accordion'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { TruncatedCell } from '@theopenlane/ui/truncated-cell'
import { ChevronDown, Minus, Plus, SquarePlay } from 'lucide-react'
import { ControlCategoryIcon } from '@/components/shared/control-category-icon-mapper/control-category-icon-mapper'
import { pluralizeWithCount } from '@/utils/strings'
import { groupRowsByCategory, rowLabel, type TTrustCenterControlRow } from './trust-center-control-rows'

type TPublishControlsDialogProps = {
  rows: TTrustCenterControlRow[]
  isPublishing: boolean
  onClose: () => void
  onPublish: () => void
}

const PublishControlsDialog: React.FC<TPublishControlsDialogProps> = ({ rows, isPublishing, onClose, onPublish }) => {
  const removalCount = rows.filter((row) => row.isPublished).length

  return (
    <Dialog open onOpenChange={(open) => !open && !isPublishing && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Publish controls</DialogTitle>
          <DialogDescription>
            You are about to publish {pluralizeWithCount(rows.length - removalCount, 'addition')} and {pluralizeWithCount(removalCount, 'removal')} to your Trust Center.
          </DialogDescription>
        </DialogHeader>
        <Accordion type="multiple" className="max-h-[50vh] w-full overflow-y-auto">
          {groupRowsByCategory(rows).map(({ category, rows: categoryRows }) => (
            <AccordionItem key={category} value={category} className="mb-2 rounded-lg border px-3">
              <AccordionTrigger className="flex w-full cursor-pointer items-center justify-between bg-unset py-3">
                <div className="flex items-center gap-2">
                  <ChevronDown size={16} className="shrink-0" />
                  <ControlCategoryIcon category={category} size={16} className="text-primary" />
                  <span className="font-medium">{category}</span>
                </div>
                <Badge variant="outline">{categoryRows.length}</Badge>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <ul className="flex flex-col gap-1 pl-4 text-sm text-muted-foreground">
                  {categoryRows.map((row) => (
                    <li key={row.key} className="flex items-center gap-2.5">
                      {row.isPublished ? <Minus size={12} className="shrink-0 text-destructive" aria-label="Remove" /> : <Plus size={12} className="shrink-0 text-success" aria-label="Add" />}
                      <TruncatedCell portal>{rowLabel(row)}</TruncatedCell>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <DialogFooter>
          <Button variant="secondary" disabled={isPublishing} onClick={onClose}>
            Back
          </Button>
          <Button variant="primary" icon={<SquarePlay />} iconPosition="left" disabled={isPublishing} onClick={onPublish}>
            {isPublishing ? 'Publishing...' : 'Publish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default PublishControlsDialog
