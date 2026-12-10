import { Ban, CalendarClock, CalendarPlus, FileText, FolderPen, History, KeyRound, ShieldCheck, type LucideIcon } from 'lucide-react'
import { OauthGrantOAuthAccessLevel, OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'

export const OAUTH_GRANT_KIND_LABELS: Record<OauthGrantOAuthGrantKind, string> = {
  [OauthGrantOAuthGrantKind.ORGANIZATION]: 'Organization',
  [OauthGrantOAuthGrantKind.USER]: 'Personal',
}

export const OAUTH_ACCESS_LEVEL_LABELS: Record<OauthGrantOAuthAccessLevel, string> = {
  [OauthGrantOAuthAccessLevel.READ]: 'Read',
  [OauthGrantOAuthAccessLevel.WRITE]: 'Read & write',
}

export const OAUTH_GRANT_KIND_OPTIONS = Object.entries(OAUTH_GRANT_KIND_LABELS).map(([value, label]) => ({ value, label }))

export const OAUTH_ACCESS_LEVEL_OPTIONS = Object.entries(OAUTH_ACCESS_LEVEL_LABELS).map(([value, label]) => ({ value, label }))

export const OauthGrantFilterIcons = {
  Type: KeyRound,
  Access: ShieldCheck,
  Status: Ban,
  LastUsedAt: History,
  CreatedAt: CalendarPlus,
} satisfies Record<string, LucideIcon>

export enum TokensFilterIconName {
  Name = 'Name',
  Description = 'Description',
  ExpiresAt = 'ExpiresAt',
}

export const FilterIcons: Record<TokensFilterIconName, LucideIcon> = {
  [TokensFilterIconName.Name]: FolderPen,
  [TokensFilterIconName.Description]: FileText,
  [TokensFilterIconName.ExpiresAt]: CalendarClock,
}
