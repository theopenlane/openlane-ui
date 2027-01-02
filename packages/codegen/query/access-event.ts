import { gql } from 'graphql-request'

export const GET_ACCESS_EVENTS = gql`
  query GetAccessEvents($where: AccessEventWhereInput, $first: Int, $last: Int, $after: Cursor, $before: Cursor, $orderBy: [AccessEventOrder!]) {
    accessEvents(where: $where, first: $first, last: $last, after: $after, before: $before, orderBy: $orderBy) {
      edges {
        node {
          id
          eventID
          occurredAt
          action
          trustCenterID
          accessGrantID
          subjectID
          subjectName
          subjectEmail
          resourceType
          resourceID
          resourcePath
          fileID
          host
          ipAddress
          userAgent
          accessGrant {
            id
            agency
            subAgency
          }
        }
      }
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
      totalCount
    }
  }
`
