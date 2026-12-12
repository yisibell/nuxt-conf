export interface NuxtConfEnvConfig {
  NUXT_APP_ENV: 'development' | 'ft' | 'production'
  NUXT_APP_BASE_API: string
  NUXT_APP_CDN_BASE_URL?: string
  proxy?: {
    options?: Array<{
      target: string
      pathRewrite: Record<string, string>
      pathFilter: string[]
    }>
  }
  multiCache?: {
    private: true
    routeCache?: boolean
    componentCache?: boolean
    apiAuthorization?: string
    debug?: boolean
  }

  pageTitle: string
  serviceToken: string
  enumKey?: 'foo' | 'bar'

  private?: {
    sentry?: {
      authToken?: string
    }
  }
}
