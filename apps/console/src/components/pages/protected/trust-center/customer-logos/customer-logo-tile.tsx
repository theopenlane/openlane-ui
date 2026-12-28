'use client'

import React from 'react'
import Image from 'next/image'
import { cn } from '@theopenlane/ui/lib/utils'
import { useImageFallback } from '@/hooks/useImageFallback'
import { readableTextColor } from '@/utils/color-contrast'

type CustomerLogoTileProps = {
  background: string
  src?: string | null
  alt: string
  placeholder: React.ReactNode
  className?: string
}

export const CustomerLogoTile = ({ background, src, alt, placeholder, className }: CustomerLogoTileProps) => {
  const image = useImageFallback([src])

  return (
    <div
      className={cn('relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border', className)}
      style={{ backgroundColor: background, color: readableTextColor(background) }}
    >
      {image.src ? <Image src={image.src} alt={alt} fill unoptimized className="object-contain p-1" onError={image.onError} /> : <span className="opacity-50">{placeholder}</span>}
    </div>
  )
}
