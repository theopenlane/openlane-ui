'use client'

import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { Controller, useFormContext } from 'react-hook-form'
import { type BrandFormValues } from '../brand-schema'
import { type TrustCenterSetting } from '@/lib/graphql-hooks/trust-center'
import { RenderBrandField } from '../../shared/render-field'
import PlateEditor from '@/components/shared/plate/plate-editor'
import { usePlateHydration } from '@/components/shared/plate/usePlateHydration'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { type Value } from 'platejs'
import { FormMessage } from '@theopenlane/ui/form'
import { Switch } from '@theopenlane/ui/switch'
import { SettingField, SettingValue } from '../../shared/setting-field'

interface BrandingTextSectionProps {
  isReadOnly: boolean
  setting: TrustCenterSetting
  warning?: React.ReactNode
}

export const BrandingTextSection = ({ isReadOnly, warning, setting }: BrandingTextSectionProps) => {
  const {
    register,
    control,
    watch,
    resetField,
    formState: { errors },
  } = useFormContext<BrandFormValues>()
  const hydrate = usePlateHydration({ resetField })
  const { convertToReadOnly } = usePlateEditor()
  const overviewVariant = watch('overviewRichTextEnabled') ? 'trustCenter' : 'plain'

  return (
    <Card>
      <CardContent>
        {warning}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-base font-medium">Title and Overview</p>
            <p className="text-sm text-inverted-muted-foreground">This information appears prominently at the top of your Trust Center and is used for SEO.</p>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-base font-medium">Title</p>
              <p className="text-sm text-inverted-muted-foreground">The headline shown at the top of your trust center.</p>
            </div>
            <RenderBrandField name="title" label="Title" component="input" isReadOnly={isReadOnly} setting={setting} register={register} />
            {!isReadOnly && <FormMessage error={errors.title} />}
          </div>

          <SettingField
            label="Overview formatting"
            description="Show the headings, bulleted lists, links, quotes and inline code from your overview on your trust center. When off, your overview keeps its current appearance."
          >
            {isReadOnly ? (
              <SettingValue value={setting?.overviewRichTextEnabled ? 'Enabled' : 'Disabled'} />
            ) : (
              <Controller
                control={control}
                name="overviewRichTextEnabled"
                render={({ field }) => <Switch aria-label="Show overview formatting on your trust center" checked={!!field.value} onCheckedChange={field.onChange} />}
              />
            )}
          </SettingField>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-base font-medium">Overview</p>
              <p className="text-sm text-inverted-muted-foreground">A summary of your security posture, compliance efforts, and any key details or contact information visitors should know.</p>
            </div>
            {isReadOnly ? (
              <div className="rounded-md px-3 py-2">
                {setting?.overview ? convertToReadOnly(setting.overview, 0, { padding: 0 }) : <p className="text-sm text-muted-foreground italic">No information provided</p>}
              </div>
            ) : (
              <Controller
                control={control}
                name="overview"
                render={({ field }) => (
                  <PlateEditor
                    key={overviewVariant}
                    initialValue={field.value as string | Value}
                    onChange={field.onChange}
                    onHydrate={hydrate(field.name)}
                    variant={overviewVariant}
                    placeholder="Overview"
                  />
                )}
              />
            )}
            {!isReadOnly && <FormMessage error={errors.overview} />}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
