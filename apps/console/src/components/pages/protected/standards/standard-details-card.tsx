'use client'

import React from 'react'
import { TextCursorInput, Hammer, BookKey, FileStack, Link, Tag, Shapes, Building2 } from 'lucide-react'
import { useGetStandardDetails } from '@/lib/graphql-hooks/standard'
import { ExternalLinkValue } from '@/components/shared/external-link/external-link-value'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { AuditPropertyRows } from '@/components/shared/property-row/audit-property-rows'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { TagsCell } from '@/components/shared/crud-base/columns/tags-cell'
import StandardChip from './shared/standard-chip'
import { isCustomStandard } from './custom-framework/custom-framework'

type TStandardDetailsCardProps = {
  standardId: string
}

const StandardDetailsCard: React.FC<TStandardDetailsCardProps> = ({ standardId }) => {
  const { data, isLoading, error } = useGetStandardDetails(standardId)

  if (isLoading) return <div>Loading...</div>
  if (error || !data?.standard) return <div>Error loading details.</div>

  const standard = data.standard
  const isCustom = isCustomStandard(standard)

  return (
    <PropertyCard>
      <PropertyRow icon={<TextCursorInput size={16} />} label="Short name">
        {standard.shortName ? <StandardChip referenceFramework={standard.shortName} truncate className="min-w-0 max-w-full shrink" /> : null}
      </PropertyRow>
      <PropertyRow icon={<Hammer size={16} />} label="Governing body">
        {standard.governingBody}
      </PropertyRow>
      <PropertyRow icon={<BookKey size={16} />} label="Framework">
        {standard.framework}
      </PropertyRow>
      <PropertyRow icon={<Shapes size={16} />} label="Category">
        {standard.standardType}
      </PropertyRow>
      <PropertyRow icon={<FileStack size={16} />} label="Version">
        {standard.version}
      </PropertyRow>
      <PropertyRow icon={<FileStack size={16} />} label="Revision">
        {standard.revision}
      </PropertyRow>
      <PropertyRow icon={<Building2 size={16} />} label="Owner">
        {isCustom ? 'Your organization' : 'Openlane'}
      </PropertyRow>
      <PropertyRow icon={<Link size={16} />} label="Link">
        <ExternalLinkValue value={standard.link} fallback={<EmptyValue />} />
      </PropertyRow>
      <AuditPropertyRows record={standard} showAuthors={isCustom} />
      <PropertyRow icon={<Tag size={16} />} label="Tags">
        {standard.tags?.length ? <TagsCell tags={standard.tags} /> : null}
      </PropertyRow>
    </PropertyCard>
  )
}

export default StandardDetailsCard
