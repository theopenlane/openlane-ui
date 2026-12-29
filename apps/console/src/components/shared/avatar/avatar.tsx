import { type Entity, type Group, type Organization, type User } from '@repo/codegen/src/schema'
import { Avatar as AvatarComponent, AvatarFallback, AvatarImage } from '@theopenlane/ui/avatar'
import { useImageFallback } from '@/hooks/useImageFallback'
import { storedImageUrl, storedLogoUrl } from '@/lib/stored-image'

export type AvatarEntityLike = {
  displayName?: string | null
  isDeleted?: boolean
  avatarRemoteURL?: string | null
  gravatarLogoURL?: string | null
  logoURL?: string | null
  avatarLocalFileID?: string | null
  logoFileID?: string | null
}

export interface AvatarProps {
  fallbackClassName?: string
  entity?: User | Organization | Group | Entity | AvatarEntityLike | null
  variant?: 'small' | 'medium' | 'large' | 'extra-large'
  className?: string
}

export const avatarImageSources = (entity?: AvatarEntityLike | null) => [
  storedImageUrl('avatar', entity?.avatarLocalFileID),
  storedLogoUrl(entity?.logoFileID),
  entity?.avatarRemoteURL,
  entity?.gravatarLogoURL,
  entity?.logoURL,
]

export const getAvatarFallbackText = (entity: AvatarEntityLike, variant?: AvatarProps['variant']): string => entity.displayName?.substring(0, variant === 'small' ? 1 : 2) || 'N/A'

export const Avatar = ({ variant, entity, className, fallbackClassName }: AvatarProps) => {
  const { src, onError } = useImageFallback(avatarImageSources(entity))

  if (!entity) return null

  return (
    <AvatarComponent variant={variant} className={className}>
      {src && <AvatarImage src={src} alt={entity.displayName ?? ''} onLoadingStatusChange={(status) => status === 'error' && onError()} />}
      <AvatarFallback className={fallbackClassName}>{getAvatarFallbackText(entity, variant)}</AvatarFallback>
    </AvatarComponent>
  )
}
