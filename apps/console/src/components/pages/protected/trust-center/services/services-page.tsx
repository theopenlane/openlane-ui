'use client'

import { SERVICES_FIELD_INPUTS, toServicesFormValues, useServicesForm } from './services-schema'
import { SettingSectionPage } from '../shared/setting-section-page'
import { ServiceOverviewSection } from './sections/service-overview-section'
import { ServiceDetailsSection } from './sections/service-details-section'
import { FedrampGuidanceProvider, FedrampReadiness } from '../shared/fedramp-guidance'

const HREF = '/trust-center/services'

const ServicesPage: React.FC = () => {
  const methods = useServicesForm()

  return (
    <SettingSectionPage heading="Services" href={HREF} methods={methods} toFormValues={toServicesFormValues} fieldInputs={SERVICES_FIELD_INPUTS}>
      {(section) => (
        <FedrampGuidanceProvider {...section}>
          <FedrampReadiness href={HREF} />
          <ServiceOverviewSection {...section} />
          <ServiceDetailsSection {...section} />
        </FedrampGuidanceProvider>
      )}
    </SettingSectionPage>
  )
}

export default ServicesPage
