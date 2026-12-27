'use client'
import React, { useEffect, useState } from 'react'
import { BookText, Rocket, SearchCheck } from 'lucide-react'
import { Card } from '@theopenlane/ui/cardpanel'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { activatable } from '@theopenlane/ui/lib/a11y'
import { useFormContext, Controller } from 'react-hook-form'
import { docsHelpAvailable } from '@repo/dally/ai'
import { useOrganization } from '@/hooks/useOrganization'
import { getOnboardingNeedsControls } from '@/lib/storage/onboarding-frameworks'
import { useDocsHelpNavigate } from '@/components/shared/docs-help/docs-help-context'
import { PROGRAM_KIND } from '../program-kind'

const StartTypeStep = () => {
  const { control } = useFormContext<{ programKindName?: string }>()
  const { currentOrgId } = useOrganization()
  const navigateDocs = useDocsHelpNavigate()

  // onboarding said the org has no controls yet — gap analysis is the better
  // starting point for them
  const [recommendGapAnalysis, setRecommendGapAnalysis] = useState(false)
  useEffect(() => {
    setRecommendGapAnalysis(getOnboardingNeedsControls(currentOrgId) === true)
  }, [currentOrgId])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">How do you want to get started?</h2>
        <p className="text-sm text-muted-foreground">Choose the path that best matches your current readiness. You can switch later if your needs change.</p>
        {docsHelpAvailable && (
          <Button type="button" variant="link" className="mt-2 font-normal" icon={<BookText />} onClick={() => navigateDocs({ title: 'Gap Analysis', query: 'gap analysis', prefer: 'gapanalysis' })}>
            What is a gap analysis?
          </Button>
        )}
      </div>

      <Controller
        name="programKindName"
        control={control}
        render={({ field }) => (
          <div className="space-y-4">
            <Card
              className={`flex flex-1 items-center gap-3 rounded-xl p-4 hover:border-primary transition cursor-pointer ${field.value === PROGRAM_KIND.FRAMEWORK ? 'border-primary' : 'border-border'}`}
              aria-pressed={field.value === PROGRAM_KIND.FRAMEWORK}
              {...activatable(() => field.onChange(PROGRAM_KIND.FRAMEWORK))}
            >
              <div className="flex gap-2">
                <div className="flex items-center justify-center w-12 h-12 rounded-md bg-secondary border shrink-0">
                  <Rocket className="text-primary" size={20} />
                </div>
                <div className="flex flex-col">
                  <div className="flex gap-2 items-center">
                    <span className="font-medium">Ready to Start</span>
                    <Badge variant="outline" className="font-normal">
                      Ideal for teams that are audit-ready
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Jump straight into the audit process. This doesn&apos;t mean everything is already in place — just that you&apos;re preparing to begin the audit soon.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              className={`flex flex-1 items-center gap-3 rounded-xl p-4 hover:border-primary transition cursor-pointer ${field.value === PROGRAM_KIND.GAP_ANALYSIS ? 'border-primary' : 'border-border'}`}
              aria-pressed={field.value === PROGRAM_KIND.GAP_ANALYSIS}
              {...activatable(() => field.onChange(PROGRAM_KIND.GAP_ANALYSIS))}
            >
              <div className="flex gap-2">
                <div className="flex items-center justify-center w-12 h-12 rounded-md bg-secondary border shrink-0">
                  <SearchCheck className="text-primary" size={20} />
                </div>
                <div className="flex flex-col">
                  <div className="flex gap-2 items-center">
                    <span className="font-medium">Gap Analysis First</span>
                    {recommendGapAnalysis && (
                      <Badge variant="green" className="font-normal">
                        Recommended
                      </Badge>
                    )}
                    <Badge variant="outline" className="font-normal">
                      Great for teams new to compliance
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Run a gap analysis before committing to an audit timeline. Identify missing pieces and prioritize what to fix first.</p>
                </div>
              </div>
            </Card>
          </div>
        )}
      />
    </div>
  )
}

export default StartTypeStep
