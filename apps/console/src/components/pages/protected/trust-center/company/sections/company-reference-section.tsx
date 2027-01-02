import { useFormContext } from 'react-hook-form'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { type CompanyFormValues } from '../company-schema'
import { RenderBrandField } from '../../shared/render-field'
import { SettingField } from '../../shared/setting-field'
import { type TSettingSectionProps } from '../../shared/setting-section-page'

export const CompanyReferenceSection = ({ isReadOnly, setting }: TSettingSectionProps) => {
  const { register } = useFormContext<CompanyFormValues>()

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
        </div>
      </CardContent>
    </Card>
  )
}
