'use client'

import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@theopenlane/ui/lib/utils'
import { type SuggestedLogo } from './hooks/use-suggested-vendor-logos'

type TSuggestedLogoGridProps = {
  logos: SuggestedLogo[]
  selectedId: string | null
  onSelect: (logo: SuggestedLogo) => void
}

export const SuggestedLogoGrid: React.FC<TSuggestedLogoGridProps> = ({ logos, selectedId, onSelect }) => {
  const [failedUrls, setFailedUrls] = useState<readonly string[]>([])
  const loadableLogos = logos.flatMap((logo) => {
    const src = logo.previewUrls.find((url) => !failedUrls.includes(url))
    return src ? [{ logo, src }] : []
  })

  if (loadableLogos.length === 0) return null

  return (
    <div>
      <p className="text-sm font-medium mb-2">Suggested Logos</p>
      <div className="grid grid-cols-4 gap-3">
        {loadableLogos.map(({ logo, src }) => (
          <button
            key={logo.id}
            type="button"
            onClick={() => onSelect(logo)}
            className={cn(
              'relative flex flex-col items-center gap-1.5 rounded-lg border p-3 cursor-pointer transition-all bg-transparent hover:bg-muted/50',
              selectedId === logo.id ? 'border-primary ring-1 ring-primary/30' : 'border-border',
            )}
          >
            {selectedId === logo.id && (
              <div className="absolute top-1 right-1">
                <Check size={14} className="text-primary" />
              </div>
            )}
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={logo.name} className="max-h-full max-w-full object-contain" onError={() => setFailedUrls((failed) => [...failed, src])} />
            </div>
            <span className="text-xs text-muted-foreground truncate w-full text-center">{logo.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
