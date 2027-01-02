import { useFormContext } from 'react-hook-form'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { FormMessage } from '@theopenlane/ui/form'
import { type CompanyFormValues } from '../company-schema'
import { RenderBrandField } from '../../shared/render-field'
import { SettingField } from '../../shared/setting-field'
import { type TSettingSectionProps } from '../../shared/setting-section-page'

export const CompanyInfoSection = ({ isReadOnly, setting }: TSettingSectionProps) => {
  const {
    register,
    formState: { errors },
  } = useFormContext<CompanyFormValues>()

  return (
    <Card id="company-info" className="scroll-mt-20">
      <CardContent>
        <div className="flex flex-col gap-6">
          <p className="text-base font-medium">Company</p>

          <SettingField label="Name" description="The company name shown on your trust center." fedramp="companyName">
            <RenderBrandField name="companyName" label="Company name" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField label="Description" description="A short description of your company and what you do.">
            <RenderBrandField name="companyDescription" label="Briefly describe your company" component="textarea" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField
            label="Company domain"
            description="Your primary website domain. Used for links from the trust center back to your site, and as your FedRAMP website when you set no product website URL."
          >
            <RenderBrandField name="companyDomain" label="https://example.com" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField
            label="Security email address"
            description="Public contact email for responsible disclosure of security vulnerabilities. Also published as your FedRAMP Security contact when no contact has the type Security."
          >
            <RenderBrandField name="securityContact" label="security@company.com" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
            {!isReadOnly && <FormMessage error={errors.securityContact} />}
          </SettingField>
        </div>
      </CardContent>
    </Card>
  )
}
