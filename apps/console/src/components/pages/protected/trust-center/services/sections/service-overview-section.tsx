import { Controller, useFormContext } from 'react-hook-form'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { Input } from '@theopenlane/ui/input'
import { Textarea } from '@theopenlane/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { formatDate, formatDateOnly } from '@/utils/date'
import { type ServiceOverviewFormValues, type ServicesFormValues } from '../services-schema'
import { DateInput } from '../../shared/date-input'
import {
  BUSINESS_CATEGORY_OPTIONS,
  CERTIFICATION_CLASS_OPTIONS,
  CERTIFICATION_PATH_OPTIONS,
  CERTIFICATION_TYPE_OPTIONS,
  DEPLOYMENT_MODEL_OPTIONS,
  optionLabel,
  SERVICE_MODEL_OPTIONS,
  type TOption,
} from '../../shared/service-options'
import { SettingField, SettingValue } from '../../shared/setting-field'
import { type TTrustCenterServiceOverview } from '../../shared/setting-json-types'
import { type TSettingSectionProps } from '../../shared/setting-section-page'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_DATA_DOCS_URL } from '@/constants/docs'

const NOT_SET = 'NOT_SET'

type TOverviewTextName = Exclude<keyof ServiceOverviewFormValues, 'nextOngoingCertificationDate'>

type TSelectName = 'serviceModel' | 'businessCategory' | 'deploymentModel' | 'certificationType' | 'certificationPath' | 'certificationClass'

export const ServiceOverviewSection = ({ isReadOnly, setting, previewSetting }: TSettingSectionProps) => {
  const { register, control } = useFormContext<ServicesFormValues>()
  const published: TTrustCenterServiceOverview = setting.serviceOverview ?? {}
  const shown: TTrustCenterServiceOverview = isReadOnly ? published : (previewSetting?.serviceOverview ?? {})

  const textField = (name: TOverviewTextName, label: string, placeholder: string, description?: string) => (
    <SettingField label={label} description={description} fedramp={`overview.${name}`}>
      {isReadOnly ? <SettingValue value={published[name]} /> : <Input {...register(`overview.${name}`)} placeholder={placeholder} className="w-full" />}
    </SettingField>
  )

  const selectField = (name: TSelectName, label: string, options: TOption[]) => (
    <SettingField label={label} fedramp={name}>
      {isReadOnly ? (
        <SettingValue value={optionLabel(options, setting[name])} />
      ) : (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Select value={field.value ?? NOT_SET} onValueChange={(value) => field.onChange(value === NOT_SET ? null : value)}>
              <SelectTrigger aria-label={label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_SET}>Not set</SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      )}
    </SettingField>
  )

  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-base font-medium">Service overview</p>
            <p className="text-sm text-inverted-muted-foreground">
              Describe the service offering this trust center represents. All of these fields are optional. FedRAMP requires some of them, and each one says so.{' '}
              <Link href={`${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#service-identification`} newTab>
                How these fields are published
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {textField('name', 'Service name', 'Service name', 'The name your offering is marketed under.')}
            {textField('acronym', 'Acronym', 'Acronym', 'The short form of the service name.')}
          </div>

          <SettingField label="Service description" description="A summary of the offering." fedramp="overview.description">
            {isReadOnly ? <SettingValue value={published.description} /> : <Textarea {...register('overview.description')} placeholder="Briefly describe your service" className="w-full" />}
          </SettingField>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {selectField('serviceModel', 'Service model', SERVICE_MODEL_OPTIONS)}
            {selectField('deploymentModel', 'Deployment model', DEPLOYMENT_MODEL_OPTIONS)}
            {textField('securityCategory', 'Security category', 'Moderate')}
            {selectField('businessCategory', 'Business category', BUSINESS_CATEGORY_OPTIONS)}
            {textField('fedrampPackageId', 'FedRAMP package ID', 'FedRAMP package ID')}
            {textField('ueiNumber', 'UEI number', 'UEI number')}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {selectField('certificationType', 'Certification type', CERTIFICATION_TYPE_OPTIONS)}
            {selectField('certificationPath', 'Certification path', CERTIFICATION_PATH_OPTIONS)}
            {selectField('certificationClass', 'Certification class', CERTIFICATION_CLASS_OPTIONS)}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {textField('assessorName', 'Independent assessor name', 'Assessor name')}
            {textField('assessorId', 'Assessor ID', 'Assessor ID')}
            {textField('advisorName', 'Advisor name', 'Advisor name')}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <SettingField label="Next ongoing certification date" fedramp="overview.nextOngoingCertificationDate">
              {isReadOnly ? (
                <SettingValue value={formatDateOnly(published.nextOngoingCertificationDate, '')} />
              ) : (
                <Controller control={control} name="overview.nextOngoingCertificationDate" render={({ field }) => <DateInput name={field.name} value={field.value} onChange={field.onChange} />} />
              )}
            </SettingField>
            <SettingField label="Last updated" description="Set automatically when the service overview changes.">
              <SettingValue value={formatDate(shown.lastUpdated, '')} />
            </SettingField>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
