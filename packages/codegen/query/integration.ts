import { gql } from 'graphql-request'

export const GET_INTEGRATIONS = gql`
  query GetIntegrations($where: IntegrationWhereInput) {
    integrations(where: $where) {
      edges {
        node {
          id
          name
          kind
          integrationType
          definitionID
          definitionSlug
          family
          status
          tags
          description
          metadata
          health
          primaryDirectory
          createdAt
          createdBy
          environmentName
          scopeName
          credentials
          config
          operationConfig
        }
      }
    }
  }
`

export const DELETE_INTEGRATION = gql`
  mutation DeleteIntegration($deleteIntegrationId: ID!) {
    deleteIntegration(id: $deleteIntegrationId) {
      deletedID
    }
  }
`

export const GET_DIRECTORY_SYNC_INTEGRATIONS = gql`
  query GetDirectorySyncIntegrations($where: IntegrationWhereInput) {
    integrations(where: $where) {
      edges {
        node {
          id
          name
          status
          definitionID
          operationConfig
        }
      }
    }
  }
`
