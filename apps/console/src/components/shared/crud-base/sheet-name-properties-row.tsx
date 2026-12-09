import React from 'react'

type TSheetNamePropertiesRowProps = {
  name: React.ReactNode
  properties: React.ReactNode
}

export const SheetNamePropertiesRow = ({ name, properties }: TSheetNamePropertiesRowProps) => (
  <div className="mb-6 flex flex-wrap items-start gap-x-20">
    <div className="min-w-75 basis-75">{name}</div>
    <div className="mt-9 min-w-0 grow basis-105">{properties}</div>
  </div>
)
