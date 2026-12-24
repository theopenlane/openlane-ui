import { type PageInfo } from '@repo/codegen/src/schema'
import { type Edge } from '@repo/dally/connection'

export { getNodes, type Edge } from '@repo/dally/connection'

export type ConnectionNode<TConnection extends { edges?: Array<Edge<unknown>> | null }> = NonNullable<NonNullable<NonNullable<TConnection['edges']>[number]>['node']>

export type Connection<T> = {
  edges?: Array<Edge<T>> | null
  totalCount?: number | null
  pageInfo?: PageInfo | null
}
