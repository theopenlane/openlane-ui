import { Controller, useFormContext } from 'react-hook-form'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { Switch } from '@theopenlane/ui/switch'
import { type CompanyFormValues } from '../company-schema'
import { RenderBrandField } from '../../shared/render-field'
import { SettingField, SettingValue } from '../../shared/setting-field'
import { type TSettingSectionProps } from '../../shared/setting-section-page'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL } from '@/constants/docs'

export const CompanyReferenceSection = ({ isReadOnly, setting }: TSettingSectionProps) => {
  const { register, control } = useFormContext<CompanyFormValues>()

  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-base font-medium">Reference</p>
            <p className="text-sm text-inverted-muted-foreground">Links visitors can follow from your trust center. All of them are optional.</p>
          </div>

          <SettingField label="Status page URL" description="Link to your public status page.">
            <RenderBrandField name="statusPageURL" label="https://status.example.com" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField label="Product website URL" description="Link to the website of the product or service this trust center covers." fedramp="productURL">
            <RenderBrandField name="productURL" label="https://example.com/product" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField label="Secure configuration guidance URL" description="Link to your guidance for configuring the product or service securely." fedramp="secureConfigurationURL">
            <RenderBrandField name="secureConfigurationURL" label="https://docs.example.com/secure-configuration" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField label="Trust center programmatic access URL" description="Link to where your trust center can be read programmatically." fedramp="programmaticAccessURL">
            <RenderBrandField name="programmaticAccessURL" label="https://example.com/trust/api" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
          </SettingField>

          <SettingField
            label="Programmatic access to documents"
            description={
              <>
                Let a person with approved document access create an API token on your trust center and read the documents they can open through the API. Protected documents stay behind the same
                access rules, and every request is recorded as an access event.{' '}
                <Link href={`${TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL}#programmatic-access`} newTab>
                  How programmatic access meets FedRAMP requirements
                </Link>
              </>
            }
          >
            {isReadOnly ? (
              <SettingValue value={setting.apiAccessEnabled ? 'Enabled' : 'Disabled'} />
            ) : (
              <Controller
                control={control}
                name="apiAccessEnabled"
                render={({ field }) => <Switch aria-label="Enable programmatic access to documents for access grant holders" checked={field.value} onCheckedChange={field.onChange} />}
              />
            )}
          </SettingField>
        </div>
      </CardContent>
    </Card>
  )
}
