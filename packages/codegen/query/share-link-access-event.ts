import { gql } from 'graphql-request'

export const GET_ALL_SHARE_LINK_ACCESS_EVENTS = gql`
  query ShareLinkAccessEventsWithFilter($where: ShareLinkAccessEventWhereInput, $orderBy: [ShareLinkAccessEventOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    shareLinkAccessEvents(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          createdAt
          createdBy
          fileID
          id
          ipAddress
          shareLinkID
          updatedAt
          updatedBy
          updatedByImpersonator
          userAgent
        }
      }
      pageInfo {
        endCursor
        startCursor
        hasPreviousPage
        hasNextPage
      }
    }
  }
`
