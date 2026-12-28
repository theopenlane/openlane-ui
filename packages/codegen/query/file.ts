import { gql } from 'graphql-request'

export const GET_FILE_DOWNLOAD_LINKS = gql`
  query GetFileDownloadLinks($where: FileWhereInput, $first: Int) {
    files(where: $where, first: $first) {
      edges {
        node {
          id
          downloadURL
        }
      }
    }
  }
`

export const GET_AVATAR_DOWNLOAD_LINKS = gql`
  query GetAvatarDownloadLinks($fileIds: [ID!]!, $first: Int!) {
    orgMemberships(where: { hasUserWith: [{ avatarLocalFileIDIn: $fileIds }] }, first: $first) {
      edges {
        node {
          user {
            avatarFile {
              id
              downloadURL
            }
          }
        }
      }
    }
    organizations(where: { avatarLocalFileIDIn: $fileIds }, first: $first) {
      edges {
        node {
          avatarFile {
            id
            downloadURL
          }
        }
      }
    }
    groups(where: { avatarLocalFileIDIn: $fileIds, isManaged: false }, first: $first) {
      edges {
        node {
          avatarFile {
            id
            downloadURL
          }
        }
      }
    }
  }
`

export const GET_FILE_DOWNLOAD_URL = gql`
  query GetFileDownloadURL($fileId: ID!) {
    file(id: $fileId) {
      id
      downloadURL
    }
  }
`

export const GET_FILES = gql`
  query GetFiles($where: FileWhereInput, $orderBy: [FileOrder!], $first: Int, $last: Int, $before: Cursor, $after: Cursor, $withEvidence: Boolean! = false) {
    files(where: $where, orderBy: $orderBy, first: $first, last: $last, before: $before, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
      edges {
        node {
          id
          name
          providedFileName
          providedFileSize
          providedFileExtension
          detectedMimeType
          downloadURL
          categoryName
          createdAt
          evidence @include(if: $withEvidence) {
            controls(first: 25) {
              edges {
                node {
                  id
                  refCode
                  referenceFramework
                }
              }
            }
            subcontrols(first: 25) {
              edges {
                node {
                  id
                  refCode
                  referenceFramework
                  controlID
                }
              }
            }
          }
        }
      }
    }
  }
`
