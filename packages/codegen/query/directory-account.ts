import { gql } from 'graphql-request'

export const GET_ALL_DIRECTORY_ACCOUNTS = gql`
  query DirectoryAccountsWithFilter($where: DirectoryAccountWhereInput, $orderBy: [DirectoryAccountOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    directoryAccounts(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          canonicalEmail
          createdAt
          createdBy
          department
          displayID
          displayName
          environmentID
          environmentName
          externalID
          familyName
          givenName
          id
          integrationID
          jobTitle
          lastSeenIP
          observedAt
          organizationUnit
          profile
          rawProfileFileID
          scopeID
          scopeName
          secondaryKey
          sourceVersion
          updatedAt
          updatedBy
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

export const DIRECTORY_ACCOUNT = gql`
  query DirectoryAccount($directoryAccountId: ID!) {
    directoryAccount(id: $directoryAccountId) {
      canonicalEmail
      createdAt
      createdBy
      department
      displayID
      displayName
      environmentID
      environmentName
      externalID
      familyName
      givenName
      id
      integrationID
      jobTitle
      lastSeenIP
      observedAt
      organizationUnit
      profile
      rawProfileFileID
      scopeID
      scopeName
      secondaryKey
      sourceVersion
      updatedAt
      updatedBy
    }
  }
`

export const CREATE_DIRECTORY_ACCOUNT = gql`
  mutation CreateDirectoryAccount($input: CreateDirectoryAccountInput!) {
    createDirectoryAccount(input: $input) {
      directoryAccount {
        id
      }
    }
  }
`

export const UPDATE_DIRECTORY_ACCOUNT = gql`
  mutation UpdateDirectoryAccount($updateDirectoryAccountId: ID!, $input: UpdateDirectoryAccountInput!) {
    updateDirectoryAccount(id: $updateDirectoryAccountId, input: $input) {
      directoryAccount {
        id
      }
    }
  }
`

export const DELETE_DIRECTORY_ACCOUNT = gql`
  mutation DeleteDirectoryAccount($deleteDirectoryAccountId: ID!) {
    deleteDirectoryAccount(id: $deleteDirectoryAccountId) {
      deletedID
    }
  }
`

export const GET_DIRECTORIES = gql`
  query GetDirectories($where: DirectoryAccountWhereInput, $first: Int, $after: Cursor) {
    directoryAccountsGroupBy(field: DIRECTORY_NAME, where: $where, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          key
          count
          directoryAccounts(first: 1) {
            edges {
              node {
                id
                sourceDefinitionID
              }
            }
          }
        }
      }
    }
  }
`

export const GET_ACCESS_REVIEW_ACCOUNTS = gql`
  query GetAccessReviewAccounts($where: DirectoryAccountWhereInput, $first: Int, $after: Cursor, $withPersonnel: Boolean!) {
    directoryAccounts(where: $where, orderBy: [{ field: created_at, direction: ASC }], first: $first, after: $after) {
      totalCount
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          displayName
          givenName
          familyName
          canonicalEmail
          externalID
          accountType
          status
          mfaState
          observedAt
          integrationID
          sourceDefinitionID
          identityHolder @include(if: $withPersonnel) {
            id
            fullName
            title
            status
            endDate
            isActive
          }
          memberships(first: 100, where: { removedAtIsNil: true }) {
            totalCount
            edges {
              node {
                directoryGroup {
                  displayName
                }
              }
            }
          }
        }
      }
    }
  }
`
