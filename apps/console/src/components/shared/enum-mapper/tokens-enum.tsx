import { CalendarClock, FileText, FolderPen, type LucideIcon } from 'lucide-react'
import { OauthGrantOAuthAccessLevel, OauthGrantOAuthGrantKind } from '@repo/codegen/src/schema'

export const OAUTH_GRANT_KIND_LABELS: Record<OauthGrantOAuthGrantKind, string> = {
  [OauthGrantOAuthGrantKind.ORGANIZATION]: 'Organization',
  [OauthGrantOAuthGrantKind.USER]: 'Personal',
}

export const OAUTH_ACCESS_LEVEL_LABELS: Record<OauthGrantOAuthAccessLevel, string> = {
  [OauthGrantOAuthAccessLevel.READ]: 'Read',
  [OauthGrantOAuthAccessLevel.WRITE]: 'Read & write',
}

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
