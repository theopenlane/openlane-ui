'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Ellipsis, SquareTerminal } from 'lucide-react'
import { Logo } from '@theopenlane/ui/logo'

const TILE_CLASS_NAME = 'flex size-12 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted'

type AppTilesProps = {
  logoURI?: string
}

export const AppTiles: React.FC<AppTilesProps> = ({ logoURI }) => {
  const [failedLogo, setFailedLogo] = useState<string>()
  const showLogo = !!logoURI && logoURI.startsWith('https://') && failedLogo !== logoURI

  return (
    <div className="flex items-center justify-center gap-3" aria-hidden>
      <span className={TILE_CLASS_NAME}>
        {showLogo ? (
          <Image src={logoURI} alt="" width={48} height={48} unoptimized referrerPolicy="no-referrer" className="size-full object-contain p-2" onError={() => setFailedLogo(logoURI)} />
        ) : (
          <SquareTerminal size={22} className="text-muted-foreground" />
        )}
      </span>
      <Ellipsis size={18} className="text-muted-foreground" />
      <span className={TILE_CLASS_NAME}>
        <Logo asIcon width={24} />
      </span>
    </div>
  )
}
