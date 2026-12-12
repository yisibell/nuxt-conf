import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadNuxt } from '@nuxt/kit'
import { expect, it, onTestFinished } from 'vitest'
import nuxtConf from '../src/module'
import { loadConfigSnapshot } from '../src/runtime/version'

const config = {
  apiToken: 'token',
  database: { password: 'password', host: 'localhost' },
  private: 'private-by-default',
  marked: { private: true, token: 'marked' },
}

it.each([
  { privateKeys: undefined, hiddenKeys: ['private', 'marked'] },
  { privateKeys: ['private'], hiddenKeys: ['private', 'marked'] },
  { privateKeys: ['apiToken', 'database'], hiddenKeys: ['apiToken', 'database', 'private', 'marked'] },
  { privateKeys: ['database.password'], hiddenKeys: ['private', 'marked'] },
  { privateKeys: [], hiddenKeys: ['private', 'marked'] },
  { privateKeys: ['apiToken'], hiddenKeys: ['apiToken', 'private', 'marked'], fromConf: true },
  { privateKeys: false as const, hiddenKeys: ['marked'] },
  { privateKeys: false as const, hiddenKeys: ['marked'], fromConf: true },
])('applies privateKeys $privateKeys to public outputs (case %#)', async ({ privateKeys, hiddenKeys, fromConf }) => {
  const rootDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-private-keys-'))
  onTestFinished(() => rmSync(rootDir, { force: true, recursive: true }))
  const configDir = join(rootDir, 'config/env')
  mkdirSync(configDir, { recursive: true })
  writeFileSync(join(configDir, 'env.development.ts'), `export default ${JSON.stringify(config)}`)

  const nuxt = await loadNuxt({
    cwd: process.cwd(),
    overrides: {
      rootDir,
      modules: [[nuxtConf, { privateKeys: fromConf ? undefined : privateKeys, cdn: { enabled: false }, writeConfigToVersionFile: true }]],
      ...(fromConf ? { conf: { privateKeys } } : {}),
      compatibilityDate: '2024-12-30',
      telemetry: { enabled: false },
    },
  })
  onTestFinished(() => nuxt.close())

  const publicConfig = Object.fromEntries(Object.entries(config).filter(([key]) => !hiddenKeys.includes(key)))
  expect(nuxt.options.appConfig).toMatchObject(publicConfig)
  for (const key of hiddenKeys) {
    expect(nuxt.options.appConfig).not.toHaveProperty(key)
  }
  expect(nuxt.options.runtimeConfig).toMatchObject(config)
  expect(loadConfigSnapshot(undefined, { rootDir })).toEqual(publicConfig)
})
