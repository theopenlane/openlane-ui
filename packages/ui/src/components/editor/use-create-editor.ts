'use client'
import { type Value, TrailingBlockPlugin } from 'platejs'
import { type TPlateEditor } from 'platejs/react'
import { AIKit } from '@theopenlane/ui/components/editor/plugins/ai-kit.tsx'
import { AlignKit } from '@theopenlane/ui/components/editor/plugins/align-kit.tsx'
import { AutoformatKit } from '@theopenlane/ui/components/editor/plugins/autoformat-kit.tsx'
import { BasicBlocksKit } from '@theopenlane/ui/components/editor/plugins/basic-blocks-kit.tsx'
import { TemplatePlaceholderKit } from '@theopenlane/ui/components/editor/plugins/template-placeholder-kit.tsx'
import { BasicMarksKit } from '@theopenlane/ui/components/editor/plugins/basic-marks-kit.tsx'
import { BlockMenuKit } from '@theopenlane/ui/components/editor/plugins/block-menu-kit.tsx'
import { BlockPlaceholderKit } from '@theopenlane/ui/components/editor/plugins/block-placeholder-kit.tsx'
import { CalloutKit } from '@theopenlane/ui/components/editor/plugins/callout-kit.tsx'
import { CodeBlockKit } from '@theopenlane/ui/components/editor/plugins/code-block-kit.tsx'
import { ColumnKit } from '@theopenlane/ui/components/editor/plugins/column-kit.tsx'
import { CommentKit } from '@theopenlane/ui/components/editor/plugins/comment-kit.tsx'
import { CopilotKit } from '@theopenlane/ui/components/editor/plugins/copilot-kit.tsx'
import { CursorOverlayKit } from '@theopenlane/ui/components/editor/plugins/cursor-overlay-kit.tsx'
import { DateKit } from '@theopenlane/ui/components/editor/plugins/date-kit.tsx'
import { DiscussionKit } from '@theopenlane/ui/components/editor/plugins/discussion-kit.tsx'
import { DndKit } from '@theopenlane/ui/components/editor/plugins/dnd-kit.tsx'
import { DocxKit } from '@theopenlane/ui/components/editor/plugins/docx-kit.tsx'
import { EmojiKit } from '@theopenlane/ui/components/editor/plugins/emoji-kit.tsx'
import { ExitBreakKit } from '@theopenlane/ui/components/editor/plugins/exit-break-kit.tsx'
import { FixedToolbarKit } from '@theopenlane/ui/components/editor/plugins/fixed-toolbar-kit.tsx'
import { FloatingToolbarKit } from '@theopenlane/ui/components/editor/plugins/floating-toolbar-kit.tsx'
import { FontKit } from '@theopenlane/ui/components/editor/plugins/font-kit.tsx'
import { LineHeightKit } from '@theopenlane/ui/components/editor/plugins/line-height-kit.tsx'
import { LinkKit } from '@theopenlane/ui/components/editor/plugins/link-kit.tsx'
import { ListKit } from '@theopenlane/ui/components/editor/plugins/list-kit.tsx'
import { MarkdownKit } from '@theopenlane/ui/components/editor/plugins/markdown-kit.tsx'
import { MathKit } from '@theopenlane/ui/components/editor/plugins/math-kit.tsx'
import { MediaKit } from '@theopenlane/ui/components/editor/plugins/media-kit.tsx'
import { MentionKit } from '@theopenlane/ui/components/editor/plugins/mention-kit.tsx'
import { SlashKit } from '@theopenlane/ui/components/editor/plugins/slash-kit.tsx'
import { SuggestionKit } from '@theopenlane/ui/components/editor/plugins/suggestion-kit.tsx'
import { TableKit } from '@theopenlane/ui/components/editor/plugins/table-kit.tsx'
import { TocKit } from '@theopenlane/ui/components/editor/plugins/toc-kit.tsx'
import { ToggleKit } from '@theopenlane/ui/components/editor/plugins/toggle-kit.tsx'
import { BasicFixedToolbarKit } from '@theopenlane/ui/components/editor/plugins/basic-fixed-toolbar-kit.tsx'
import { BasicFloatingToolbarKit } from '@theopenlane/ui/components/editor/plugins/basic-floating-toolbar-kit.tsx'
import { MinimalisticFixedToolbarKit } from '@theopenlane/ui/components/editor/plugins/minimalistic-fixed-toolbar-kit.tsx'
import { MinimalisticFloatingToolbarKit } from '@theopenlane/ui/components/editor/plugins/minimalistic-floating-toolbar-kit.tsx'
import { TrustCenterFixedToolbarKit } from '@theopenlane/ui/components/editor/plugins/trust-center-fixed-toolbar-kit.tsx'
import { createReadOnlyToolbarKit } from './plugins/read-only-toolbar-kit.tsx'
import { ReadOnlyFloatingToolbarKit } from './plugins/read-only-floating-toolbar-kit.tsx'
import { DocxExportKit } from './plugins/docx-export-kit.tsx'
import { DocumentExportKit } from './plugins/document-export-kit.tsx'

export const EditorKit = [
  ...TemplatePlaceholderKit,
  /*
  Copilot kit needs to be manually implemented
  ...CopilotKit, */
  // Elements
  ...AIKit,
  ...BasicBlocksKit,
  ...CodeBlockKit,
  ...ToggleKit,
  ...TocKit,
  ...MediaKit,
  ...CalloutKit,
  ...ColumnKit,
  ...MathKit,
  ...DateKit,
  ...LinkKit,
  ...MentionKit,
  // Marks
  ...BasicMarksKit,
  ...FontKit,
  // Block Style
  ...ListKit,
  //if you move tablekit before lastkit we will have tabing issue iside table cels
  ...TableKit,
  ...AlignKit,
  ...LineHeightKit,
  // Collaboration
  ...DiscussionKit,
  ...CommentKit,
  ...SuggestionKit,
  // Editing
  ...SlashKit,
  ...AutoformatKit,
  ...CursorOverlayKit,
  ...BlockMenuKit,
  ...DndKit,
  ...EmojiKit,
  ...ExitBreakKit,
  TrailingBlockPlugin,
  // Parsers
  ...DocxKit,
  ...DocxExportKit,
  ...DocumentExportKit,
  ...MarkdownKit,
  // UI
  ...BlockPlaceholderKit,
]

export const MinimalisticKit = [...EditorKit, ...MinimalisticFixedToolbarKit, ...MinimalisticFloatingToolbarKit]

export const TrustCenterKit = [...EditorKit, ...TrustCenterFixedToolbarKit, ...MinimalisticFloatingToolbarKit]

export const BasicKit = [...EditorKit, ...BasicFixedToolbarKit, ...BasicFloatingToolbarKit]

export const AdvancedKit = [...EditorKit, ...FixedToolbarKit, ...FloatingToolbarKit]

export const ReadonlyKit = [...EditorKit]

export type MyEditor = TPlateEditor<Value, (typeof EditorKit)[number]>

export type TPlateEditorVariants = 'basic' | 'standard' | 'advanced' | 'minimal' | 'trustCenter' | 'plain' | 'readonly'

type EditorKitOptions = {
  toolbarClassName?: string
}

export const EditorKitVariant = {
  minimal: (_options?: EditorKitOptions) => MinimalisticKit,
  trustCenter: (_options?: EditorKitOptions) => TrustCenterKit,
  plain: (_options?: EditorKitOptions) => EditorKit,
  basic: (_options?: EditorKitOptions) => BasicKit,
  standard: (_options?: EditorKitOptions) => AdvancedKit,
  advanced: (_options?: EditorKitOptions) => AdvancedKit,
  readonly: (options?: EditorKitOptions) => [...EditorKit, ...createReadOnlyToolbarKit({ className: options?.toolbarClassName }), ...ReadOnlyFloatingToolbarKit],
}
