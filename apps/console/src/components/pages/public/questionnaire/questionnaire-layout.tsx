'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Logo } from '@theopenlane/ui/logo'
import { OPENLANE_WEBSITE_URL } from '@/constants'
import OfficialOnly from '@/components/shared/official-only/official-only'

interface QuestionnaireLayoutProps {
  isLoading: boolean
  removeBranding: boolean
  customLogoUrl: string | null
  children: React.ReactNode
}

export const QuestionnaireLayout: React.FC<QuestionnaireLayoutProps> = ({ isLoading, removeBranding, customLogoUrl, children }) => {
  const customLogo = !isLoading && removeBranding ? customLogoUrl : null
  const showDefaultBranding = !isLoading && !removeBranding

  return (
    <div className="flex flex-col items-center min-h-screen w-full px-4 py-12">
      {isLoading && <div className="mb-8 min-h-[30px]" />}

      {customLogo && (
        <div className="mb-8">
          <Image src={customLogo} alt="Organization logo" width={200} height={40} unoptimized className="h-auto max-h-10 w-auto max-w-[200px] object-contain" />
        </div>
      )}

      {showDefaultBranding && (
        <div className="mb-8">
          <Logo width={200} height={30} />
        </div>
      )}

      <div className="flex-1 flex justify-center items-start w-full max-w-5xl">{children}</div>

      {customLogo && (
        <div className="mt-8 pb-4">
          <Image src={customLogo} alt="Organization logo" width={120} height={24} unoptimized className="h-auto max-h-6 w-auto max-w-[120px] object-contain opacity-60" />
        </div>
      )}

      {showDefaultBranding && (
        <OfficialOnly>
          <div className="mt-8 pb-4">
            <Link href={OPENLANE_WEBSITE_URL} className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <span>Powered by</span>
              <span className="opacity-60 group-hover:opacity-100 transition-opacity">
                <Logo width={100} height={15} />
              </span>
            </Link>
          </div>
        </OfficialOnly>
      )}
    </div>
  )
}
