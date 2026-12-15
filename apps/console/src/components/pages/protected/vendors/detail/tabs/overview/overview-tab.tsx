'use client'

import React, { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import type { EntityQuery, GetEntityAssociationsQuery, UpdateEntityInput } from '@repo/codegen/src/schema'
import DescriptionField from '@/components/pages/protected/vendors/create/form/fields/description-field'
import DomainsSection from './domains-section'
import SecuritySection from './security-section'
import DependenciesSection from './dependencies-section'
import ProvidedServicesSection from './provided-services-section'
import CompanyProfileSection from './company-profile-section'
import { type TPersistOptions } from '@/components/shared/crud-base/persist-form-field'

interface OverviewTabProps {
  vendor: EntityQuery['entity']
  associations?: GetEntityAssociationsQuery
  isEditing: boolean
  canEdit: boolean
  handleUpdateField: (input: UpdateEntityInput, options?: TPersistOptions) => Promise<void>
}

type SubTab = 'domains' | 'security' | 'dependencies'

const OverviewTab: React.FC<OverviewTabProps> = ({ vendor, associations, isEditing, canEdit, handleUpdateField }) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('domains')

  return (
    <div className="space-y-6">
      <DescriptionField isEditing={isEditing} isCreate={false} initialValue={typeof vendor.description === 'string' ? vendor.description : null} />

      <CompanyProfileSection vendor={vendor} isEditing={isEditing} />

      <ProvidedServicesSection vendor={vendor} isEditing={isEditing} canEdit={canEdit} handleUpdateField={handleUpdateField} />

      <Tabs value={activeSubTab} onValueChange={(v) => setActiveSubTab(v as SubTab)} variant="solid">
        <TabsList className="w-fit">
          <TabsTrigger value="domains">Domains</TabsTrigger>
          <TabsTrigger value="security">Security Settings</TabsTrigger>
          <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
        </TabsList>

        <TabsContent value="domains">
          <DomainsSection domains={vendor.domains ?? []} vendorId={vendor.id} canEdit={canEdit} />
        </TabsContent>

        <TabsContent value="security">
          <SecuritySection vendor={vendor} isEditing={isEditing} canEdit={canEdit} handleUpdateField={handleUpdateField} />
        </TabsContent>

        <TabsContent value="dependencies">
          <DependenciesSection vendor={vendor} associations={associations} canEdit={canEdit} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default OverviewTab
