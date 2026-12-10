import { gql } from 'graphql-request'

export const GET_ALL_OAUTH_GRANTS = gql`
  query OauthGrantsWithFilter($where: OauthGrantWhereInput, $orderBy: [OauthGrantOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    oauthGrants(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          clientID
          clientName
          clientURI
          createdAt
          createdBy
          id
          installedByUserID
          isActive
          lastUsedAt
          logoURI
          revokedAt
          revokedBy
          revokedReason
          ssoAuthorizations
          updatedAt
          updatedBy
          updatedByImpersonator
          userID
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

export const OAUTH_GRANT = gql`
  query OauthGrant($oauthGrantId: ID!) {
    oauthGrant(id: $oauthGrantId) {
      clientID
      clientName
      clientURI
      createdAt
      createdBy
      id
      installedByUserID
      isActive
      lastUsedAt
      logoURI
      revokedAt
      revokedBy
      revokedReason
      ssoAuthorizations
      updatedAt
      updatedBy
      updatedByImpersonator
      userID
    }
  }
`

export const CREATE_OAUTH_GRANT = gql`
  mutation CreateOauthGrant($input: CreateOauthGrantInput!) {
    createOauthGrant(input: $input) {
      oauthGrant {
        id
      }
    }
  }
`

export const UPDATE_OAUTH_GRANT = gql`
  mutation UpdateOauthGrant($updateOauthGrantId: ID!, $input: UpdateOauthGrantInput!) {
    updateOauthGrant(id: $updateOauthGrantId, input: $input) {
      oauthGrant {
        id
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
