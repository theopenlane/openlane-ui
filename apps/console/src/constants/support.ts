import type { AuthorUser } from '@/lib/authors'

export const OPENLANE_SUPPORT_USER_ID = process.env.NEXT_PUBLIC_SUPPORT_USER_ID ?? ''

export const OPENLANE_SUPPORT_USER_NAME = process.env.NEXT_PUBLIC_SUPPORT_USER_NAME || 'Openlane Support'

export const supportUser = (): AuthorUser => ({
  id: OPENLANE_SUPPORT_USER_ID,
  displayName: OPENLANE_SUPPORT_USER_NAME,
  avatarRemoteURL: null,
  avatarLocalFileID: null,
})

export const SUPPORT_BLOCKED_PAGES = ['/user-settings/profile', '/developers/personal-access-tokens', '/cli/authorize', '/oauth/consent', '/oauth/complete']
