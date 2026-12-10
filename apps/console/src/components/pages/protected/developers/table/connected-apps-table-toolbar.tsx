import React from 'react'
import { LoaderCircle, SearchIcon } from 'lucide-react'
import { Input } from '@repo/ui/input'
import { useDebounce } from '@uidotdev/usehooks'
import { type VisibilityState } from '@repo/ui/table-types'
import { TableKeyEnum } from '@repo/ui/table-key'
import { type OauthGrantWhereInput } from '@repo/codegen/src/schema'
import { TableFilter } from '@/components/shared/table-filter/table-filter'
import ColumnVisibilityMenu from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { OAUTH_GRANT_FILTER_FIELDS } from '@/components/pages/protected/developers/table/table-config'

type TProps = {
  searching?: boolean
  searchTerm: string
  setSearchTerm: (searchTerm: string) => void
  setFilters: (filters: OauthGrantWhereInput) => void
  columnVisibility: VisibilityState
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>
  mappedColumns: { accessorKey: string; header: string }[]
}

const ConnectedAppsTableToolbar: React.FC<TProps> = ({ searching, searchTerm, setSearchTerm, setFilters, columnVisibility, setColumnVisibility, mappedColumns }) => {
  const isSearching = useDebounce(searching, 200)

  return (
    <div className="flex items-center gap-2 my-2">
      <div className="grow flex flex-row items-center gap-2">
        <Input
          icon={isSearching ? <LoaderCircle className="animate-spin" size={16} /> : <SearchIcon size={16} />}
          placeholder="Search apps"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.currentTarget.value)}
          variant="searchTable"
        />
      </div>
      <div className="grow flex flex-row items-center gap-2 justify-end">
        <ColumnVisibilityMenu mappedColumns={mappedColumns} columnVisibility={columnVisibility} setColumnVisibility={setColumnVisibility} storageKey={TableKeyEnum.OAUTH_GRANT} />
        <TableFilter filterFields={OAUTH_GRANT_FILTER_FIELDS} onFilterChange={setFilters} pageKey={TableKeyEnum.OAUTH_GRANT} />
      </div>
    </div>
  )
}

export default ConnectedAppsTableToolbar
