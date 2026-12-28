import { bindings, defineConfig, defineWorker } from 'cf/config'

const RUNTIME_VARS = [
  'API_REST_URL',
  'AUTH_TRUST_HOST',
  'COOKIE_DOMAIN',
  'COOKIE_PLAYWRIGHT_INSECURE',
  'SESSION_COOKIE_DOMAIN',
  'SESSION_COOKIE_NAME',
  'SESSION_COOKIE_EXPIRATION_MINUTES',
  'SESSION_NEXAUTH_MAX_AGE',
  'AUTH_GITHUB_ID',
  'AUTH_GOOGLE_ID',
  'CHROME_EXTENSION_ID',
  'PIRSCH_CLIENT_ID',
  'GCS_LOG_BUCKET',
  'GOOGLE_AI_MODEL_NAME',
  'GOOGLE_AI_PROJECT_ID',
  'GOOGLE_AI_REGION',
  'GOOGLE_DOCS_AI_REGION',
  'GOOGLE_DOCS_RAG_CORPUS_ID',
  'GOOGLE_RAG_CORPUS_ID',
  'GOOGLE_MODEL_ARMOR_MODE',
  'GOOGLE_MODEL_ARMOR_PROJECT_ID',
  'GOOGLE_MODEL_ARMOR_REGION',
  'GOOGLE_MODEL_ARMOR_TEMPLATE_ID',
  'AI_SYSTEM_INSTRUCTION',
  'CONTROL_FRAMEWORK_INSTRUCTION',
  'CONTROL_SUGGESTIONS_INSTRUCTION',
  'POLICY_SYSTEM_INSTRUCTION',
  'MAX_OUTPUT_TOKENS',
  'TEMPERATURE',
]

const runtimeVars = Object.fromEntries(
  RUNTIME_VARS.flatMap((name) => {
    const value = process.env[name]
    return value ? [[name, bindings.text(value)]] : []
  }),
)

export default defineConfig({
  worker: defineWorker({
    name: 'openlane-ui',
    entrypoint: 'vinext/server/fetch-handler',
    placement: { mode: 'smart' },
    compatibilityDate: '2026-12-22',
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true, issues: { enabled: true }, logs: { enabled: true } },
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*', '!/icons/*', '!/images/*'],
    },
    env: {
      ...runtimeVars,
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv({ id: '798ca500227442f7b61560035be936d5' }),
      AUTH_SECRET: bindings.secret(),
      AUTH_GITHUB_SECRET: bindings.secret(),
      AUTH_GOOGLE_SECRET: bindings.secret(),
      API_FORWARDER_SECRET: bindings.secret(),
      CLOUDFLARE_INGRESS_SECRET: bindings.secret(),
      DEVREV_AAT: bindings.secret(),
      GOOGLE_GENERATIVE_AI_API_KEY: bindings.secret(),
      GOOGLE_SERVICE_ACCOUNT_KEY_B64: bindings.secret(),
      PIRSCH_SECRET: bindings.secret(),
      RECAPTCHA_SECRET_KEY: bindings.secret(),
      STRIPE_SECRET_KEY: bindings.secret(),
    },
  }),
})
