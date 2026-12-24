export type TTrustCenterStatus = 'LIVE' | 'NOT_LIVE' | 'PENDING' | 'UNKNOWN'

export type TTrustCenterStatusResponse = {
  status: TTrustCenterStatus
  publicUrl: string
  isPublicUrlVerified: boolean
}
