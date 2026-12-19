import { useState } from 'react'
import { type TPagination } from '@theopenlane/ui/pagination-types'
import { sliceByPagination } from '@/utils/pagination'
import { DEFAULT_PAGINATION } from '@/constants/pagination'

export const useLocalPages = <TRow>(rows: TRow[]) => {
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)
  const pageCount = Math.max(1, Math.ceil(rows.length / pagination.pageSize))
  const page = Math.min(pagination.page, pageCount)

  return {
    pageRows: sliceByPagination(rows, { ...pagination, page }),
    pagination: { ...pagination, page },
    setPagination,
    resetPage: () => setPagination((current) => ({ ...current, page: 1, query: { first: current.pageSize } })),
    paginationMeta: { totalCount: rows.length, pageInfo: { hasNextPage: page < pageCount, hasPreviousPage: page > 1 } },
  }
}
