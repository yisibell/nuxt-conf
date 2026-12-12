import { defineNuxtConfig } from 'nuxt/config'
import type { NuxtConfModuleOptions } from '../src/types'
import { getJobConfHostName } from './config/getJobConf'

const isFt = process.env.NUXT_APP_ENV === 'ft'

export default defineNuxtConfig({
  modules: ['../src/module'],

  app: { head: { title: 'Nuxt playground' } },

  css: [
    '~/assets/styles/index.scss',
  ],

  appConfig: {
    job_host_name: getJobConfHostName(),
  },

  runtimeConfig: {
    some_custom_key: 1,
  },

  compatibilityDate: '2024-12-30',

  conf: {
    privateKeys: process.env.PLAYGROUND_PRIVATE_KEYS === 'false' ? false : ['serviceToken'],
    injectRuntimeConfig: true,
    cdn: { enabled: process.env.PLAYGROUND_CDN !== 'false' },
    injectSentryRelease: true,
    sentryReleaseMode: isFt ? 'cdn-version' : 'sentry-release',
    writeConfigToVersionFile: true,
    writePrivateConfigToVersionFile: process.env.PLAYGROUND_PRIVATE_SNAPSHOT === 'true',
    nuxtOptions: {
      'proxy': 'proxy',
      'multiCache': 'multiCache',
      'app.head.title': { from: 'pageTitle', override: true },
    },
    upload: {
      enabled: isFt,
      keyPrefix: 'nuxt/mb',
      glob: ['**', '!**/*.map'],
      concurrency: 4,
      publish: { options: { simulate: true } },
      reporter: false,
    },
  } satisfies NuxtConfModuleOptions,
})
