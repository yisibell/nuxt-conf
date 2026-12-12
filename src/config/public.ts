import { isPlainObject } from 'lodash-es'
import type { NuxtConfConfigObject } from '../types'

export const getPublicConfig = (
  config: NuxtConfConfigObject<Record<string, any>>,
  privateKeys?: ReadonlySet<string>,
) => {
  const publicConfig: NuxtConfConfigObject<Record<string, any>> = {}

  for (const [key, value] of Object.entries(config)) {
    if (privateKeys?.has(key) || (isPlainObject(value) && value.private === true)) {
      continue
    }
    publicConfig[key] = value
  }

  return publicConfig
}
