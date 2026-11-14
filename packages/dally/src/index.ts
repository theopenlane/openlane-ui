export const openlaneAPIUrl = process.env.NEXT_PUBLIC_OPENLANE_URL!
export const openlaneGQLUrl = `${process.env.NEXT_PUBLIC_OPENLANE_URL!}/query`
export const websocketGQLUrl = openlaneGQLUrl.replace(/^https/, 'wss').replace(/^http/, 'ws')

export const sessionCookieName = process.env.SESSION_COOKIE_NAME
export const sessionCookieDomain = process.env.SESSION_COOKIE_DOMAIN
export const sessionCookieExpiration = process.env.SESSION_COOKIE_EXPIRATION_MINUTES
export const allowedLoginDomains = !!process.env.NEXT_PUBLIC_ALLOWED_LOGIN_DOMAINS ? process.env.NEXT_PUBLIC_ALLOWED_LOGIN_DOMAINS?.split(',') : []

export const cookieDomain = process.env.COOKIE_DOMAIN || '.theopenlane.io'

export const csrfCookieName = process.env.NEXT_PUBLIC_CSRF_COOKIE_NAME || 'ol.csrf-token'
export const csrfHeader = process.env.NEXT_PUBLIC_CSRF_HEADER || 'X-CSRF-Token'

export const includeQuestionnaireCreation = process.env.NEXT_PUBLIC_INCLUDE_QUESTIONNAIRE_CREATION
export const surveyLicenseKey = process.env.NEXT_PUBLIC_SURVEYJS_KEY

export const pirschAnalyticsKey = process.env.NEXT_PUBLIC_PIRSCH_KEY
export const isDevelopment = process.env.NODE_ENV === 'development'
export const useInsecureCookies = process.env.COOKIE_PLAYWRIGHT_INSECURE === 'true' || isDevelopment

export const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY

const vercelHost = process.env.NEXT_PUBLIC_VERCEL_BRANCH_URL || process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : 'http://localhost:3001')

export const chatAppId = process.env.NEXT_PUBLIC_CHAT_APP_ID

export const devrevChatEnabled = process.env.NEXT_PUBLIC_ENABLE_DEVREV_CHAT === 'true'

export const announcementBannerEnabled = process.env.NEXT_PUBLIC_ANNOUNCEMENT_BANNER_ENABLED === 'true'
export const announcementBannerMessage = process.env.NEXT_PUBLIC_ANNOUNCEMENT_BANNER_MESSAGE
export const announcementBannerLinkUrl = process.env.NEXT_PUBLIC_ANNOUNCEMENT_BANNER_LINK_URL
export const announcementBannerLinkLabel = process.env.NEXT_PUBLIC_ANNOUNCEMENT_BANNER_LINK_LABEL

export const cname = process.env.NEXT_PUBLIC_CUSTOMDOMAIN_CNAME

export const paymentMethodBypassEmailDomains = (process.env.NEXT_PUBLIC_PAYMENT_METHOD_BYPASS_EMAIL_DOMAINS ?? 'theopenlane.io')
  .split(',')
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean)

export const stripeSecretKey = process.env.STRIPE_SECRET_KEY

export const soc1BadgeImageUrl = process.env.NEXT_PUBLIC_SOC_1_BADGE_IMAGE_URL
export const soc2BadgeImageUrl = process.env.NEXT_PUBLIC_SOC_2_BADGE_IMAGE_URL
export const soc3BadgeImageUrl = process.env.NEXT_PUBLIC_SOC_3_BADGE_IMAGE_URL
