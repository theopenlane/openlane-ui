'use client'

import React from 'react'
import { InfoIcon } from 'lucide-react'
import { useFormContext } from 'react-hook-form'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { SystemTooltip } from '@theopenlane/ui/system-tooltip'
import { cn } from '@theopenlane/ui/lib/utils'
import { type EntityQuery } from '@repo/codegen/src/schema'
import { CopyIconButton } from '@/components/shared/copy-icon-button/copy-icon-button'
import { JsonValue, populatedJsonEntries } from '@/components/shared/json-fields/json-fields'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { MetaItem } from '@/components/pages/protected/exposure/detail/meta-item'
import { formatAddressLines } from '@/utils/address'
import { toHumanLabel } from '@/utils/strings'
import { isRecord } from '@/utils/type-guards'
import { type EditVendorFormData } from '../../../hooks/use-form-schema'
import { VendorAddressEditor } from './vendor-address-editor'
import { AdditionalInfoHeading, VendorMetadataEditor } from './vendor-metadata-editor'

interface CompanyProfileSectionProps {
  vendor: EntityQuery['entity']
  isEditing: boolean
}

const VatNumberEditor: React.FC = () => {
  const { control } = useFormContext<EditVendorFormData>()

  return (
    <FormField
      control={control}
      name="vatNumber"
      render={({ field }) => (
        <FormItem>
          <div className="flex items-center gap-2">
            <FormLabel>VAT Number</FormLabel>
            <SystemTooltip icon={<InfoIcon size={14} className="mx-1 mt-1" />} content="Start with the two-letter country code." portal />
          </div>
          <FormControl>
            <Input {...field} value={field.value ?? ''} onBlur={() => field.onChange(field.value?.trim())} placeholder="e.g. DE123456789" />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

const CompanyProfileView: React.FC<{ addressLines: string[]; vatNumber: string }> = ({ addressLines, vatNumber }) => {
  return (
    <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
      {addressLines.length > 0 && (
        <MetaItem label="Address">
          <address className="not-italic">
            {addressLines.map((line, index) => (
              <div key={index}>{line}</div>
            ))}
          </address>
        </MetaItem>
      )}
      {vatNumber && (
        <MetaItem label="VAT Number">
          <span className="font-mono">{vatNumber}</span>
          <CopyIconButton value={vatNumber} label="VAT number" />
        </MetaItem>
      )}
    </div>
  )
}

const AdditionalInfo: React.FC<{ entries: [string, unknown][]; separated: boolean }> = ({ entries, separated }) => (
  <div className={cn('space-y-3', separated && 'border-t pt-4')}>
    <AdditionalInfoHeading />
    <div className="grid grid-cols-1 gap-x-8 gap-y-3 @2xl:grid-cols-2">
      {entries.map(([key, value]) => (
        <PropertyRow key={key} label={toHumanLabel(key)}>
          <JsonValue value={value} />
        </PropertyRow>
      ))}
    </div>
  </div>
)

const CompanyProfileSection: React.FC<CompanyProfileSectionProps> = ({ vendor, isEditing }) => {
  const vatNumber = vendor.vatNumber?.trim() ?? ''
  const addressLines = formatAddressLines(vendor.address ?? {})
  const metadataEntries = isRecord(vendor.vendorMetadata) ? populatedJsonEntries(vendor.vendorMetadata) : []

  const hasAddressOrVat = !!vatNumber || addressLines.length > 0

  if (!isEditing && !hasAddressOrVat && metadataEntries.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="vendor-company-profile" className="@container w-full space-y-4 pb-4">
      <h3 id="vendor-company-profile" className="font-medium">
        Company Profile
      </h3>

      {isEditing ? (
        <>
          <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2">
            <VendorAddressEditor />
            <VatNumberEditor />
          </div>
          <div className="border-t pt-4">
            <VendorMetadataEditor />
          </div>
        </>
      ) : (
        <>
          {hasAddressOrVat && <CompanyProfileView addressLines={addressLines} vatNumber={vatNumber} />}
          {metadataEntries.length > 0 && <AdditionalInfo entries={metadataEntries} separated={hasAddressOrVat} />}
        </>
      )}
    </section>
  )
}

export default CompanyProfileSection
