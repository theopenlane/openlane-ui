'use client'

import { ListStyleType } from '@platejs/list'
import { useListToolbarButton, useListToolbarButtonState } from '@platejs/list/react'
import { BoldIcon, Code2Icon, ItalicIcon, ListIcon, StrikethroughIcon, UnderlineIcon } from 'lucide-react'
import { KEYS } from 'platejs'
import { useEditorReadOnly } from 'platejs/react'

import { LinkToolbarButton } from './link-toolbar-button'
import { MarkToolbarButton } from './mark-toolbar-button'
import { ToolbarButton, ToolbarGroup } from './toolbar'
import { TurnIntoToolbarButton, turnIntoItems } from './turn-into-toolbar-button'
import { useShortcutSuffix } from 'console/src/components/shared/shortcut-suffix/shortcut-suffix.tsx'

// the block types the trust center keeps when it sanitizes stored rich text
const TRUST_CENTER_BLOCK_TYPES: string[] = [KEYS.p, 'h1', 'h2', 'h3', KEYS.blockquote]

const trustCenterTurnIntoItems = turnIntoItems.filter((item) => TRUST_CENTER_BLOCK_TYPES.includes(item.value))

function BulletedListButton() {
  const state = useListToolbarButtonState({ nodeType: ListStyleType.Disc })
  const { props } = useListToolbarButton(state)

  return (
    <ToolbarButton {...props} tooltip="Bulleted list">
      <ListIcon />
    </ToolbarButton>
  )
}

// TrustCenterToolbarButtons offers only the formatting the public trust center renders
export function TrustCenterToolbarButtons() {
  const readOnly = useEditorReadOnly()
  const { suffix } = useShortcutSuffix()

  return (
    <div className="flex w-full">
      {!readOnly && (
        <>
          <ToolbarGroup>
            <TurnIntoToolbarButton items={trustCenterTurnIntoItems} />
          </ToolbarGroup>

          <ToolbarGroup>
            <MarkToolbarButton nodeType={KEYS.bold} tooltip={`Bold (${suffix}+B)`}>
              <BoldIcon />
            </MarkToolbarButton>

            <MarkToolbarButton nodeType={KEYS.italic} tooltip={`Italic (${suffix}+I)`}>
              <ItalicIcon />
            </MarkToolbarButton>

            <MarkToolbarButton nodeType={KEYS.underline} tooltip={`Underline (${suffix}+U)`}>
              <UnderlineIcon />
            </MarkToolbarButton>

            <MarkToolbarButton nodeType={KEYS.strikethrough} tooltip={`Strikethrough (${suffix}+⇧+M)`}>
              <StrikethroughIcon />
            </MarkToolbarButton>

            <MarkToolbarButton nodeType={KEYS.code} tooltip={`Code (${suffix}+E)`}>
              <Code2Icon />
            </MarkToolbarButton>
          </ToolbarGroup>

          <ToolbarGroup>
            <BulletedListButton />
            <LinkToolbarButton />
          </ToolbarGroup>
        </>
      )}
    </div>
  )
}
