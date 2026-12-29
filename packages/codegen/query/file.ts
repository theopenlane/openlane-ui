import { gql } from 'graphql-request'

const STORED_IMAGE_LOCATION_FRAGMENT = gql`
  fragment StoredImageLocation on File {
    id
    storagePath
    detectedMimeType
    detectedContentType
    presignedURL @include(if: $withPresignedURL)
  }
`

export const GET_STORED_FILE_LOCATION = gql`
  ${STORED_IMAGE_LOCATION_FRAGMENT}
  query GetStoredFileLocation($fileId: ID!, $withPresignedURL: Boolean!) {
    files(where: { id: $fileId }, first: 1) {
      edges {
        node {
          ...StoredImageLocation
        }
      }
    }
  }
`

export const GET_STORED_AVATAR_LOCATION = gql`
  ${STORED_IMAGE_LOCATION_FRAGMENT}
  query GetStoredAvatarLocation($fileId: ID!, $withPresignedURL: Boolean!) {
    orgMemberships(where: { hasUserWith: [{ avatarLocalFileID: $fileId }] }, first: 1) {
      edges {
        node {
          user {
            avatarFile {
              ...StoredImageLocation
            }
          }
        }
      }
    }
    organizations(where: { avatarLocalFileID: $fileId }, first: 1) {
      edges {
        node {
          avatarFile {
            ...StoredImageLocation
          }
        }
      }
    }
    groups(where: { avatarLocalFileID: $fileId, isManaged: false }, first: 1) {
      edges {
        node {
          avatarFile {
            ...StoredImageLocation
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
