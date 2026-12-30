export const buildInvitePath = (token: string): string => `/invite?token=${encodeURIComponent(token)}`
