'use client'

import React from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@radix-ui/react-accordion'
import { Button } from '@theopenlane/ui/button'
import { ChevronDown, ChevronRight, Minus, SquarePlus } from 'lucide-react'
import CountPill from '@/components/shared/count-badge/count-pill'
import { ControlCategoryIcon } from '@/components/shared/control-category-icon-mapper/control-category-icon-mapper'
import TrustCenterControlCard, { type TControlCardActions } from './trust-center-control-card'
import { type TControlGroup, type TTrustCenterControlRow } from './trust-center-control-rows'

type TControlDomainSectionsProps = {
  groups: TControlGroup[]
  openSections: string[]
  onOpenSectionsChange: (sections: string[]) => void
  actions: TControlCardActions
  onSetAdded?: (rows: TTrustCenterControlRow[], added: boolean) => void
}

const ControlDomainSections: React.FC<TControlDomainSectionsProps> = ({ groups, openSections, onOpenSectionsChange, actions, onSetAdded }) => (
  <Accordion type="multiple" value={openSections} onValueChange={onOpenSectionsChange} className="w-full">
    {groups.map(({ category, rows }) => {
      const Chevron = openSections.includes(category) ? ChevronDown : ChevronRight
      const toggleableRows = rows.filter((row) => row.trustCenterControlId || (actions.canCreateControl && !row.hasRefCodeConflict))
      const areAllAdded = toggleableRows.every(actions.isAdded)
      return (
        <AccordionItem key={category} value={category}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
            <AccordionTrigger className="flex cursor-pointer items-center gap-2 bg-unset text-left text-lg font-semibold">
              <Chevron size={22} className="shrink-0" />
              <ControlCategoryIcon category={category} size={20} className="text-primary" />
              <span>{category}</span>
              <CountPill count={rows.length} />
            </AccordionTrigger>
            {onSetAdded && actions.canEditTrustCenter && toggleableRows.length > 0 && (
              <Button variant="secondary" size="md" icon={areAllAdded ? <Minus size={16} /> : <SquarePlus size={16} />} iconPosition="left" onClick={() => onSetAdded(toggleableRows, !areAllAdded)}>
                {areAllAdded ? 'Remove All' : 'Add All'}
              </Button>
            )}
          </div>
          <AccordionContent>
            <ul className="flex flex-col gap-2">
              {rows.map((row) => (
                <TrustCenterControlCard key={row.key} row={row} actions={actions} />
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      )
    })}
  </Accordion>
)

export default ControlDomainSections
