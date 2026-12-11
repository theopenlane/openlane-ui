import { type PageInfo } from '@repo/codegen/src/schema'

export type Edge<T> = { node?: T | null } | null

export type ConnectionNode<TConnection extends { edges?: Array<Edge<unknown>> | null }> = NonNullable<NonNullable<NonNullable<TConnection['edges']>[number]>['node']>

export type Connection<T> = {
  edges?: Array<Edge<T>> | null
  totalCount?: number | null
  pageInfo?: PageInfo | null
}

export const getNodes = <T>(connection?: Pick<Connection<T>, 'edges'> | null): T[] => (connection?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))
