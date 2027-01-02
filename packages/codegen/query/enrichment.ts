import { gql } from 'graphql-request'

export const GET_ALL_ENRICHMENTS = gql`
  query EnrichmentsWithFilter($where: EnrichmentWhereInput, $orderBy: [EnrichmentOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    enrichments(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          company
          contract
          createdAt
          createdBy
          entityID
          id
          observedAt
          security
          source
          sourceURL
          updatedAt
          updatedBy
          updatedByImpersonator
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

export const ENRICHMENT = gql`
  query Enrichment($enrichmentId: ID!) {
    enrichment(id: $enrichmentId) {
      company
      contract
      createdAt
      createdBy
      entityID
      id
      observedAt
      security
      source
      sourceURL
      updatedAt
      updatedBy
      updatedByImpersonator
    }
  }
`

export const CREATE_ENRICHMENT = gql`
  mutation CreateEnrichment($input: CreateEnrichmentInput!) {
    createEnrichment(input: $input) {
      enrichment {
        id
      }
    }
  }
`

export const UPDATE_ENRICHMENT = gql`
  mutation UpdateEnrichment($updateEnrichmentId: ID!, $input: UpdateEnrichmentInput!) {
    updateEnrichment(id: $updateEnrichmentId, input: $input) {
      enrichment {
        id
      }
    }
  }
`

export const DELETE_ENRICHMENT = gql`
  mutation DeleteEnrichment($deleteEnrichmentId: ID!) {
    deleteEnrichment(id: $deleteEnrichmentId) {
      deletedID
    }
  }
`

export const CREATE_CSV_BULK_ENRICHMENT = gql`
  mutation CreateBulkCSVEnrichment($input: Upload!) {
    createBulkCSVEnrichment(input: $input) {
      enrichments {
        id
      }
    }
  }
`

export const BULK_DELETE_ENRICHMENT = gql`
  mutation DeleteBulkEnrichment($ids: [ID!]!) {
    deleteBulkEnrichment(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const BULK_EDIT_ENRICHMENT = gql`
  mutation UpdateBulkEnrichment($ids: [ID!]!, $input: UpdateEnrichmentInput!) {
    updateBulkEnrichment(ids: $ids, input: $input) {
      updatedIDs
    }
  }
`
