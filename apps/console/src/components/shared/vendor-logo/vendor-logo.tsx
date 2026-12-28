'use client'

import React from 'react'
import Image from 'next/image'
import { Building2 } from 'lucide-react'
import { useImageFallback } from '@/hooks/useImageFallback'

export const VendorLogo = ({ name, logoUrl }: { name: string; logoUrl?: string }) => {
  const { src, onError } = useImageFallback([logoUrl])

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
      {src ? (
        <Image src={src} alt={`${name} logo`} width={32} height={32} unoptimized className="h-full w-full object-contain p-1" onError={onError} />
      ) : (
        <Building2 size={16} className="text-muted-foreground" />
      )}
    </div>
  )
}
