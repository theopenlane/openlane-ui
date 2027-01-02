'use client'

import { COMPANY_FIELD_INPUTS, toCompanyFormValues, useCompanyForm } from './company-schema'
import { SettingSectionPage } from '../shared/setting-section-page'
import { CompanyInfoSection } from './sections/company-info-section'
import { CompanyContactsSection } from './sections/company-contacts-section'
import { CompanyReferenceSection } from './sections/company-reference-section'
import { FedrampGuidanceProvider, FedrampReadiness } from '../shared/fedramp-guidance'

const HREF = '/trust-center/company'

const CompanyPage: React.FC = () => {
  const methods = useCompanyForm()

  return (
    <SettingSectionPage heading="Company" href={HREF} methods={methods} toFormValues={toCompanyFormValues} fieldInputs={COMPANY_FIELD_INPUTS}>
      {(section) => (
        <FedrampGuidanceProvider {...section}>
          <FedrampReadiness href={HREF} />
          <CompanyInfoSection {...section} />
          <CompanyContactsSection {...section} />
          <CompanyReferenceSection {...section} />
        </FedrampGuidanceProvider>
      )}
    </SettingSectionPage>
  )
}

export default CompanyPage
