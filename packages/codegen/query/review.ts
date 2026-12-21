import { gql } from 'graphql-request'

export const GET_ALL_REVIEWS = gql`
  query ReviewsWithFilter($where: ReviewWhereInput, $orderBy: [ReviewOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor, $withLatestComment: Boolean = false) {
    reviews(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          approved
          approvedAt
          createdAt
          createdBy
          details
          environmentID
          environmentName
          externalID
          externalOwnerID
          externalURI
          id
          rawPayload
          reportedAt
          reviewedAt
          reviewKindName
          reviewClassificationName
          internalOwner
          internalOwnerUser {
            id
            displayName
          }
          internalOwnerGroup {
            id
            displayName
          }
          internalOwnerIdentityHolder {
            id
            fullName
            email
          }
          reviewedBy
          reviewedByUser {
            id
            displayName
          }
          reviewedByGroup {
            id
            displayName
          }
          reviewedByIdentityHolder {
            id
            fullName
            email
          }
          scopeID
          scopeName
          source
          status
          summary
          systemOwned
          tags
          title
          updatedAt
          updatedBy
          controls {
            edges {
              node {
                __typename
                id
                refCode
                referenceFramework
              }
            }
          }
          subcontrols {
            edges {
              node {
                __typename
                id
                refCode
                referenceFramework
              }
            }
          }
          latestComments: comments(first: 1, orderBy: [{ field: created_at, direction: DESC }]) @include(if: $withLatestComment) {
            totalCount
            edges {
              node {
                id
                text
                createdBy
                createdAt
              }
            }
          }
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

export const REVIEW = gql`
  query Review($reviewId: ID!) {
    review(id: $reviewId) {
      approved
      approvedAt
      createdAt
      createdBy
      details
      environmentID
      environmentName
      externalID
      externalOwnerID
      externalURI
      id
      metadata
      rawPayload
      reportedAt
      reviewedAt
      reviewKindName
      reviewClassificationName
      internalOwner
      internalOwnerUser {
        id
        displayName
      }
      internalOwnerGroup {
        id
        displayName
      }
      internalOwnerIdentityHolder {
        id
        fullName
        email
      }
      reviewedBy
      reviewedByUser {
        id
        displayName
      }
      reviewedByGroup {
        id
        displayName
      }
      reviewedByIdentityHolder {
        id
        fullName
        email
      }
      delegateName
      delegateUser {
        id
        displayName
      }
      delegateGroup {
        id
        displayName
      }
      delegateIdentityHolder {
        id
        fullName
        email
      }
      scopeID
      scopeName
      source
      status
      summary
      systemOwned
      tags
      title
      updatedAt
      updatedBy
      controls {
        totalCount
        edges {
          node {
            __typename
            id
            refCode
            referenceFramework
            title
            status
          }
        }
      }
      subcontrols {
        totalCount
        edges {
          node {
            __typename
            id
            controlID
            refCode
            referenceFramework
            title
            status
          }
        }
      }
      riskEdges: risks(first: 1) {
        edges {
          node {
            id
          }
        }
      }
      vendorEntities: entities(first: 1, where: { hasEntityTypeWith: [{ name: "vendor" }] }) {
        edges {
          node {
            id
          }
        }
      }
      comments {
        edges {
          node {
            id
            displayID
            text
            createdAt
            createdBy
            updatedAt
            updatedBy
          }
        }
      }
    }
  }
`

export const CREATE_REVIEW = gql`
  mutation CreateReview($input: CreateReviewInput!, $reviewFiles: [Upload!]) {
    createReview(input: $input, reviewFiles: $reviewFiles) {
      review {
        id
      }
    }
  }
`

export const UPDATE_REVIEW = gql`
  mutation UpdateReview($updateReviewId: ID!, $input: UpdateReviewInput!, $reviewFiles: [Upload!], $reviewFilesMetadata: [FileMetadataInput!]) {
    updateReview(id: $updateReviewId, input: $input, reviewFiles: $reviewFiles, reviewFilesMetadata: $reviewFilesMetadata) {
      review {
        id
      }
    }
  }
`

export const DELETE_REVIEW = gql`
  mutation DeleteReview($deleteReviewId: ID!) {
    deleteReview(id: $deleteReviewId) {
      deletedID
    }
  }
`

export const CREATE_CSV_BULK_REVIEW = gql`
  mutation CreateBulkCsvReview($input: Upload!) {
    createBulkCSVReview(input: $input) {
      reviews {
        id
      }
    }
  }
`

export const BULK_EDIT_REVIEW = gql`
  mutation UpdateBulkReview($ids: [ID!]!, $input: UpdateReviewInput!) {
    updateBulkReview(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const BULK_DELETE_REVIEW = gql`
  mutation DeleteBulkReview($ids: [ID!]!) {
    deleteBulkReview(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const GET_REVIEW_ASSOCIATIONS = gql`
  query GetReviewAssociations($reviewId: ID!, $withPlatforms: Boolean!, $withSystemDetails: Boolean!) {
    review(id: $reviewId) {
      controls {
        edges {
          node {
            id
            refCode
            displayID
            description
          }
        }
        totalCount
      }
      subcontrols {
        edges {
          node {
            id
            refCode
            displayID
            description
          }
        }
        totalCount
      }
      findings {
        edges {
          node {
            id
            displayID
            displayName
          }
        }
        totalCount
      }
      remediations {
        edges {
          node {
            id
            title
            displayID
          }
        }
        totalCount
      }
      vulnerabilities {
        edges {
          node {
            id
            cveID
            externalID
            displayID
            displayName
          }
        }
        totalCount
      }
      entities {
        edges {
          node {
            id
            name
            displayName
          }
        }
        totalCount
      }
      tasks {
        edges {
          node {
            id
            title
            displayID
          }
        }
        totalCount
      }
      assets {
        edges {
          node {
            id
            name
            displayName
          }
        }
        totalCount
      }
      programs {
        edges {
          node {
            id
            name
            displayID
          }
        }
        totalCount
      }
      risks {
        edges {
          node {
            id
            name
            displayID
          }
        }
        totalCount
      }
      platforms @include(if: $withPlatforms) {
        edges {
          node {
            id
            name
            displayID
          }
        }
        totalCount
      }
      systemDetails @include(if: $withSystemDetails) {
        edges {
          node {
            id
            systemName
            displayID
          }
        }
        totalCount
      }
    }
  }
`

export const GET_REVIEW_FILES_PAGINATED = gql`
  query GetReviewFilesPaginated($reviewId: ID!, $after: Cursor, $first: Int, $before: Cursor, $last: Int, $orderBy: [FileOrder!]) {
    review(id: $reviewId) {
      files(after: $after, first: $first, before: $before, last: $last, orderBy: $orderBy) {
        pageInfo {
          endCursor
          hasNextPage
          hasPreviousPage
          startCursor
        }
        totalCount
        edges {
          node {
            name
            providedFileName
            providedFileSize
            providedFileExtension
            categoryName
            id
            uri
            downloadURL
          }
        }
      }
    }
  }
`

export const GET_REVIEW_FILE_IDS = gql`
  query GetReviewFileIds($reviewId: ID!, $first: Int, $after: Cursor) {
    review(id: $reviewId) {
      files(first: $first, after: $after) {
        pageInfo {
          endCursor
          hasNextPage
        }
        edges {
          node {
            id
          }
        }
      }
    }
  }
`

export const GET_PROGRAM_REVIEW_STATS = gql`
  query GetProgramReviewStats($programId: ID!) {
    completed: reviews(where: { status: COMPLETED, hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }

    inProgress: reviews(where: { status: IN_PROGRESS, hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }
  }
`

export const GET_REVIEW_ACTIVITY = gql`
  query ReviewActivity($where: ReviewWhereInput, $orderBy: [ReviewOrder!], $first: Int) {
    reviews(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          title
          externalID
          createdAt
        }
      }
    }
  }
`

export const GET_REVIEW_COMPLETION_STATES = gql`
  query GetReviewCompletionStates($ids: [ID!]!, $first: Int) {
    reviews(where: { idIn: $ids }, first: $first) {
      edges {
        node {
          id
          status
          metadata
        }
      }
    }
  }
`

export const GET_REVIEW_FOLLOW_UPS = gql`
  query GetReviewFollowUps($reviewId: ID!) {
    review(id: $reviewId) {
      id
      tasks(first: 100, orderBy: [{ field: created_at, direction: ASC }]) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            details
            status
            due
            taskKindName
            assignee {
              id
              displayName
            }
          }
        }
      }
    }
  }
`

export const GET_REVIEW_COMMENTS = gql`
  query GetReviewComments($reviewId: ID!) {
    review(id: $reviewId) {
      id
      comments(first: 100, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            createdAt
            createdBy
            text
          }
        }
      }
    }
  }
`

export const UPDATE_REVIEW_COMMENT = gql`
  mutation UpdateReviewComment($updateReviewCommentId: ID!, $input: UpdateNoteInput!) {
    updateReviewComment(id: $updateReviewCommentId, input: $input) {
      review {
        id
      }
    }
  }
`
