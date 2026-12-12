import type { NuxtConfEnvConfig } from './env.types'

export default {
  pageTitle: 'nuxt-conf playground',
  enumKey: 'foo',
  serviceToken: 'playground-sample-only',
} satisfies Partial<NuxtConfEnvConfig>
