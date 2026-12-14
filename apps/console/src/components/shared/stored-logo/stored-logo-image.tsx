'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { useStoredImage } from '@/lib/graphql-hooks/stored-image'

type TStoredLogoImageProps = {
  fileId?: string | null
  remoteUrl?: string | null
  alt: string
  size: number
  className?: string
}

export const StoredLogoImage = ({ fileId, remoteUrl, alt, size, className }: TStoredLogoImageProps) => {
  const { src, isLoading } = useStoredImage('file', fileId, remoteUrl)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (isLoading) return <span aria-hidden className={className} style={{ width: size, height: size }} />
  if (!src || failedSrc === src) return null
  return <Image src={src} alt={alt} width={size} height={size} unoptimized className={className} onError={() => setFailedSrc(src)} />
}
