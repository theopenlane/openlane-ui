import { gql } from 'graphql-request'

export const GET_ALL_OAUTH_GRANTS = gql`
  query OauthGrantsWithFilter($where: OauthGrantWhereInput, $orderBy: [OauthGrantOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    oauthGrants(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          id
          clientID
          clientName
          clientURI
          logoURI
          kind
          userID
          accessLevel
          scopes
          ssoAuthorizations
          installedByUserID
          lastUsedAt
          isActive
          revokedAt
          revokedReason
          createdAt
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

export const UPDATE_OAUTH_GRANT = gql`
  mutation UpdateOauthGrant($updateOauthGrantId: ID!, $input: UpdateOauthGrantInput!) {
    updateOauthGrant(id: $updateOauthGrantId, input: $input) {
      oauthGrant {
        id
        isActive
        revokedAt
      }
    }
  }
`

export const DELETE_OAUTH_GRANT = gql`
  mutation DeleteOauthGrant($deleteOauthGrantId: ID!) {
    deleteOauthGrant(id: $deleteOauthGrantId) {
      deletedID
    }
  }
`
