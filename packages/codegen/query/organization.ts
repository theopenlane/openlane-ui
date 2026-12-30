import { gql } from 'graphql-request'

export const GET_ALL_ORGANIZATIONS = gql`
  query GetAllOrganizations($userId: String!) {
    organizations {
      edges {
        node {
          id
          name
          displayName
          avatarRemoteURL
          personalOrg
          avatarLocalFileID
          setting {
            identityProviderLoginEnforced
            ssoExemptDomains
          }
          members(where: { userID: $userId }) {
            edges {
              node {
                id
                role
                ssoExempt
              }
            }
          }
        }
      }
    }
  }
`

export const GET_ORGANIZATION_PAYMENT_METHODS = gql`
  query GetOrganizationPaymentMethods {
    organizations {
      edges {
        node {
          id
          setting {
            paymentMethodAdded
          }
          orgSubscriptions {
            stripeSubscriptionStatus
          }
        }
      }
    }
  }
`

export const GET_ORGANIZATION_NAME_BY_ID = gql`
  query GetOrganizationNameByID($organizationId: ID!) {
    organization(id: $organizationId) {
      name
      displayName
    }
  }
`

export const GET_SINGLE_ORGANIZATION_MEMBERS = gql`
  query GetSingleOrganizationMembers($organizationId: ID!, $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    organization(id: $organizationId) {
      members(first: $first, after: $after, last: $last, before: $before) {
        edges {
          node {
            id
            createdAt
            role
            user {
              id
              displayName
              authProvider
              avatarRemoteURL
              email
              role
              createdAt
              avatarLocalFileID
            }
          }
        }
        pageInfo {
          endCursor
          startCursor
          hasPreviousPage
          hasNextPage
        }
        totalCount
      }
    }
  }
`

export const GET_INVITES = gql`
  query GetInvites($where: InviteWhereInput, $orderBy: [InviteOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    invites(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      edges {
        node {
          id
          recipient
          status
          createdAt
          expires
          role
          sendAttempts
          joinRequest
        }
      }
      pageInfo {
        startCursor
        endCursor
      }
      totalCount
    }
  }
`

export const UPDATE_INVITE = gql`
  mutation UpdateInvite($updateInviteId: ID!, $input: UpdateInviteInput!) {
    updateInvite(id: $updateInviteId, input: $input) {
      invite {
        id
      }
    }
  }
`

export const GET_ORGANIZATION_BILLING = gql`
  query GetOrganizationBilling($organizationId: ID!) {
    organization(id: $organizationId) {
      personalOrg
      stripeCustomerID
      orgSubscriptions {
        active
        expiresAt
        stripeSubscriptionStatus
        trialExpiresAt
      }
    }
  }
`

export const GET_ORGANIZATION_BILLING_ACCESS = gql`
  query GetOrganizationBillingAccess($organizationId: ID!, $userId: String!) {
    organization(id: $organizationId) {
      stripeCustomerID
    }
    orgMemberships(where: { userID: $userId }) {
      edges {
        node {
          role
        }
      }
    }
  }
`

export const GET_ORGANIZATION_BILLING_BANNER = gql`
  query GetOrganizationBillingBanner($organizationId: ID!) {
    organization(id: $organizationId) {
      personalOrg
      orgSubscriptions {
        trialExpiresAt
        expiresAt
        stripeSubscriptionStatus
      }
    }
  }
`

export const GET_ORGANIZATION_SETTING = gql`
  query GetOrganizationSetting($organizationId: ID!) {
    organization(id: $organizationId) {
      slugName
      setting {
        id
        createdAt
        updatedAt
        createdBy
        updatedBy
        domains
        billingContact
        billingEmail
        billingPhone
        billingAddress
        taxIdentifier
        tags
        geoLocation
        billingNotificationsEnabled
        allowedEmailDomains
        ssoExemptDomains
        allowSupportAccess
        identityProvider
        identityProviderClientID
        oidcDiscoveryEndpoint
        identityProviderLoginEnforced
        identityProviderAuthTested
        identityProviderJitProvisioning
        jitAllowedEmailDomains
        allowMatchingDomainsAutojoin
      }
    }
  }
`

export const GET_ORGANIZATION_DOMAINS = gql`
  query GetOrganizationDomains($organizationId: ID!) {
    organization(id: $organizationId) {
      setting {
        id
        domains
      }
    }
  }
`

export const GET_BILLING_EMAIL = gql`
  query GetBillingEmail($organizationId: ID!) {
    organization(id: $organizationId) {
      setting {
        billingEmail
      }
    }
  }
`

export const CREATE_ORGANIZATION = gql`
  mutation CreateOrganization($input: CreateOrganizationInput!) {
    createOrganization(input: $input) {
      organization {
        id
      }
    }
  }
`

export const UPDATE_ORGANIZATION = gql`
  mutation UpdateOrganization($updateOrganizationId: ID!, $input: UpdateOrganizationInput!, $avatarFile: Upload) {
    updateOrganization(id: $updateOrganizationId, input: $input, avatarFile: $avatarFile) {
      organization {
        id
      }
    }
  }
`

export const CREATE_BULK_INVITE = gql`
  mutation CreateBulkInvite($input: [CreateInviteInput!]) {
    createBulkInvite(input: $input) {
      invites {
        id
      }
    }
  }
`

export const DELETE_ORGANIZATION_INVITE = gql`
  mutation DeleteOrganizationInvite($deleteInviteId: ID!) {
    deleteInvite(id: $deleteInviteId) {
      deletedID
    }
  }
`

export const DELETE_ORGANIZATION = gql`
  mutation DeleteOrganization($deleteOrganizationId: ID!) {
    deleteOrganization(id: $deleteOrganizationId) {
      deletedID
    }
  }
`

export const LEAVE_ORGANIZATION = gql`
  mutation LeaveOrganization($organizationID: ID!) {
    leaveOrganization(organizationID: $organizationID) {
      deletedID
    }
  }
`

export const UPDATE_ORG_SETTING = gql`
  mutation UpdateOrganizationSetting($updateOrganizationSettingId: ID!, $input: UpdateOrganizationSettingInput!) {
    updateOrganizationSetting(id: $updateOrganizationSettingId, input: $input) {
      organizationSetting {
        id
      }
    }
  }
`
export const TRANSFER_ORGANIZATION_OWNERSHIP = gql`
  mutation TransferOrganizationOwnership($newOwnerEmail: String!) {
    transferOrganizationOwnership(newOwnerEmail: $newOwnerEmail) {
      invitationSent
    }
  }
`
