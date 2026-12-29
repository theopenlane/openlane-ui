'use client'

import React from 'react'
import Image from 'next/image'
import { useImageFallback } from '@/hooks/useImageFallback'
import { storedLogoUrl } from '@/lib/stored-image'

type TStoredLogoImageProps = {
  fileId?: string | null
  remoteUrl?: string | null
  alt: string
  size: number
  className?: string
}

export const StoredLogoImage = ({ fileId, remoteUrl, alt, size, className }: TStoredLogoImageProps) => {
  const { src, onError } = useImageFallback([storedLogoUrl(fileId), remoteUrl])

  if (!src) return null
  return <Image src={src} alt={alt} width={size} height={size} unoptimized className={className} onError={onError} />
}
