import { gql } from 'graphql-request'

export const GET_ALL_TRUST_CENTERS = gql`
  query GetTrustCenter {
    trustCenters {
      edges {
        node {
          id
          slug
          subprocessorURL
          pirschDomainID
          pirschAccessLink
          customDomain {
            id
            cnameRecord
            dnsVerification {
              dnsVerificationStatus
              dnsTxtRecord
              dnsTxtValue
              dnsVerificationStatusReason
            }
            mappableDomain {
              name
            }
          }
          previewStatus
          previewDomain {
            cnameRecord
          }
          setting {
            id
            title
            overview
            overviewRichTextEnabled
            noindexDefaultDomain
            disableDefaultDomain
            primaryColor
            themeMode
            foregroundColor
            secondaryForegroundColor
            font
            backgroundColor
            secondaryBackgroundColor
            accentColor
            companyName
            companyDescription
            companyDomain
            statusPageURL
            productURL
            secureConfigurationURL
            programmaticAccessURL
            apiAccessEnabled
            fedrampChecksEnabled
            contacts
            serviceOverview
            serviceModel
            deploymentModel
            businessCategory
            certificationType
            certificationPath
            certificationClass
            services
            logoFile {
              id
            }
            faviconRemoteURL
            faviconFile {
              id
            }
            logoRemoteURL
            securityContact
            ndaApprovalRequired
            enableAutoApproval
            autoApprovalRules
            accessApprovalRules
            notifySubscribersOnSubprocessorChange
            allowSubscribers
            ndaApproverGroupID
            ndaApproverGroup {
              id
              displayName
              name
            }
          }
          previewSetting {
            id
            title
            overview
            overviewRichTextEnabled
            primaryColor
            themeMode
            foregroundColor
            secondaryForegroundColor
            font
            backgroundColor
            secondaryBackgroundColor
            accentColor
            companyName
            companyDescription
            companyDomain
            statusPageURL
            productURL
            secureConfigurationURL
            programmaticAccessURL
            contacts
            serviceOverview
            serviceModel
            deploymentModel
            businessCategory
            certificationType
            certificationPath
            certificationClass
            services
            logoFile {
              id
            }
            faviconRemoteURL
            faviconFile {
              id
            }
            logoRemoteURL
            securityContact
            updatedAt
          }
          watermarkConfig {
            id
            text
            fontSize
            color
            opacity
            rotation
            isEnabled
            font
          }
        }
      }
    }
  }
`

export const GET_TRUST_CENTER_PREVIEW_DOMAIN = gql`
  query GetTrustCenterPreviewDomain {
    trustCenters {
      edges {
        node {
          id
          previewStatus
          previewDomain {
            id
          }
        }
      }
    }
  }
`

export const UPDATE_TRUST_CENTER_SETTING = gql`
  mutation UpdateTrustCenterSetting($updateTrustCenterSettingId: ID!, $input: UpdateTrustCenterSettingInput!, $faviconFile: Upload, $logoFile: Upload) {
    updateTrustCenterSetting(id: $updateTrustCenterSettingId, input: $input, faviconFile: $faviconFile, logoFile: $logoFile) {
      trustCenterSetting {
        id
        logoRemoteURL
        faviconRemoteURL
        faviconFile {
          id
        }
        logoFile {
          id
        }
      }
    }
  }
`
export const CREATE_CUSTOM_DOMAIN = gql`
  mutation CreateCustomDomain($input: CreateTrustCenterDomainInput!) {
    createTrustCenterDomain(input: $input) {
      customDomain {
        id
      }
    }
  }
`
export const SETUP_TRUST_CENTER_DOMAINS = gql`
  mutation SetupTrustCenterDomains($trustCenterID: ID!) {
    setupTrustCenterDomains(trustCenterID: $trustCenterID) {
      success
    }
  }
`
export const DELETE_CUSTOM_DOMAIN = gql`
  mutation DeleteCustomDomain($deleteCustomDomainId: ID!) {
    deleteCustomDomain(id: $deleteCustomDomainId) {
      deletedID
    }
  }
`

export const VALIDATE_CUSTOM_DOMAIN = gql`
  mutation ValidateCustomDomain($validateCustomDomainId: ID!) {
    validateCustomDomain(id: $validateCustomDomainId) {
      customDomain {
        id
        dnsVerification {
          dnsVerificationStatus
          dnsVerificationStatusReason
        }
      }
    }
  }
`

export const UPDATE_TRUST_CENTER_WATERMARK_CONFIG = gql`
  mutation UpdateTrustCenterWatermarkConfig($updateTrustCenterWatermarkConfigId: ID!, $input: UpdateTrustCenterWatermarkConfigInput!, $watermarkFile: Upload) {
    updateTrustCenterWatermarkConfig(id: $updateTrustCenterWatermarkConfigId, input: $input, watermarkFile: $watermarkFile) {
      trustCenterWatermarkConfig {
        id
      }
    }
  }
`

export const GET_ALL_TRUST_CENTER_POSTS = gql`
  query GetTrustCenterPosts($trustCenterId: ID!, $where: NoteWhereInput) {
    trustCenter(id: $trustCenterId) {
      posts(where: $where, orderBy: [{ field: created_at, direction: DESC }]) {
        edges {
          node {
            id
            text
            title
            updateType
            displayDate
            isPublic
            updatedAt
          }
        }
        totalCount
      }
    }
  }
`

export const UPDATE_TRUST_CENTER = gql`
  mutation UpdateTrustCenter($updateTrustCenterId: ID!, $input: UpdateTrustCenterInput!) {
    updateTrustCenter(id: $updateTrustCenterId, input: $input) {
      trustCenter {
        id
      }
    }
  }
`
export const UPDATE_TRUST_CENTER_POST = gql`
  mutation UpdateTrustCenterPost($updateTrustCenterPostId: ID!, $input: UpdateNoteInput!) {
    updateTrustCenterPost(id: $updateTrustCenterPostId, input: $input) {
      trustCenter {
        id
      }
    }
  }
`

export const GET_ALL_TRUST_CENTER_LAST_UPDATED = gql`
  query TrustCenterLastUpdated($trustCenterId: ID!) {
    trustCenter(id: $trustCenterId) {
      customDomain {
        cnameRecord
        updatedAt
      }
      setting {
        updatedAt
      }
      trustCenterCompliances {
        edges {
          node {
            updatedAt
          }
        }
      }
      trustCenterSubprocessors {
        edges {
          node {
            updatedAt
          }
        }
      }
      trustCenterEntities {
        edges {
          node {
            updatedAt
          }
        }
      }
      trustCenterDocs {
        edges {
          node {
            updatedAt
          }
        }
      }
      posts {
        edges {
          node {
            updatedAt
          }
        }
      }
    }
  }
`

export const GET_TRUST_CENTER_DASHBOARD = gql`
  query GetTrustCenterDashboard {
    trustCenters {
      edges {
        node {
          id
          pirschDomainID
        }
      }
    }
  }
`
