import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import gulp from 'gulp'
import awspublish from 'gulp-awspublish'
import rename from 'gulp-rename'
import { loadVersionFile } from '../version'
import type { NuxtConfS3Config, S3ConfiguredUploadOptions, S3UploadOptions, S3UploadResult, S3UploadState } from './types'

export type { NuxtConfS3Config as S3EnvironmentConfig, S3ConfiguredUploadOptions, S3UploadOptions, S3UploadResult } from './types'

const defaultReporterStates: S3UploadState[] = [
  'create',
  'update',
  'put',
  'skip',
  'cache',
  'delete',
]

/**
 * Uploads the files in a local directory to S3, preserving their relative paths.
 *
 * Pass `region` and `bucket` to upload directly. The object keys are the file
 * paths relative to `sourceDir`, with `keyPrefix` prepended when provided.
 *
 * Pass `environment` to read a named entry from `awspublish.config.cjs` and the
 * version from `version.json`. Both paths resolve relative to `rootDir`, which
 * defaults to the current working directory. Object keys include the environment
 * and version after the optional `keyPrefix`.
 *
 * @param options - Direct S3 settings or the settings for a named environment.
 * @returns A summary of the upload attempt, including the original error on
 * failure. A disabled environment resolves to `undefined`.
 * @throws If the environment configuration or version file cannot be resolved.
 *
 * @example
 * ```ts
 * import { uploadToS3 } from 'nuxt-conf/upload/s3'
 *
 * await uploadToS3({
 *   sourceDir: '.output/public',
 *   environment: 'production',
 *   keyPrefix: 'static',
 *   publish: { options: { simulate: true } },
 * })
 * ```
 */
export function uploadToS3(options: S3UploadOptions): Promise<S3UploadResult>
export function uploadToS3(options: S3UploadOptions | S3ConfiguredUploadOptions): Promise<S3UploadResult | undefined>
export async function uploadToS3(options: S3UploadOptions | S3ConfiguredUploadOptions): Promise<S3UploadResult | undefined> {
  if (!('environment' in options)) {
    return uploadDirectoryToS3(options)
  }

  const { rootDir = process.cwd(), environment, configFile = 'awspublish.config.cjs', versionFileName = 'version.json' } = options
  const configPath = resolve(rootDir, configFile)
  if (!existsSync(configPath)) {
    throw new Error(`S3 configuration file does not exist: ${configPath}`)
  }

  const imported = await import(pathToFileURL(configPath).href)
  const configs = imported.default ?? imported
  const config = configs && Object.hasOwn(configs, environment)
    ? configs[environment] as NuxtConfS3Config | undefined
    : undefined
  if (!config) {
    throw new Error(`Environment [${environment}] is missing from the S3 configuration file`)
  }

  if (!config.enabled) {
    return
  }

  const { version } = loadVersionFile(versionFileName, { rootDir })
  const credentials = config.accessKeyId && config.secretAccessKey
    ? { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey }
    : undefined

  return uploadDirectoryToS3({
    sourceDir: resolve(rootDir, options.sourceDir),
    region: config.region ?? '',
    bucket: config.bucket ?? '',
    credentials,
    keyPrefix: [options.keyPrefix, environment, version].filter(Boolean).join('/'),
    glob: options.glob,
    concurrency: options.concurrency,
    reporter: options.reporter,
    publish: options.publish,
  })
}

async function uploadDirectoryToS3({
  sourceDir,
  region,
  bucket,
  credentials,
  keyPrefix,
  glob = ['**', '!**/*.map'],
  concurrency = 10,
  reporter,
  publish: publishConfig,
}: S3UploadOptions): Promise<S3UploadResult> {
  const startedAt = performance.now()
  const destinationPrefix = keyPrefix?.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  const destination = `s3://${bucket}/${destinationPrefix ? `${destinationPrefix}/` : ''}`
  let filesProcessed = 0
  const summarize = () => {
    const duration = performance.now() - startedAt
    const totalSeconds = Math.floor(duration / 1000)
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
    const seconds = String(totalSeconds % 60).padStart(2, '0')

    return {
      region,
      bucket,
      destination,
      concurrency,
      filesProcessed,
      duration,
      durationFormatted: `${minutes}m${seconds}s`,
    }
  }

  try {
    if (!region) {
      throw new Error('S3 region is not configured')
    }

    if (!bucket) {
      throw new Error('S3 bucket is not configured')
    }

    const directory = resolve(sourceDir)
    if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`S3 upload source is not a directory: ${directory}`)
    }

    const publisher = awspublish.create({ region, params: { Bucket: bucket }, credentials })
    const { createTransformPool } = await import('object-transform-pool')
    const source = gulp.src(glob, {
      cwd: directory,
      base: directory,
      encoding: false,
    })
    const rewriteKey = rename((filePath) => {
      if (keyPrefix) {
        filePath.dirname = `${keyPrefix}/${filePath.dirname}`
      }
    })
    const publish = createTransformPool(
      () => publisher.publish(publishConfig?.headers, publishConfig?.options),
      { concurrency },
    )
    const reporters = reporter === false
      ? []
      : [awspublish.reporter({ states: reporter?.states ?? defaultReporterStates })]

    // Count output as it is drained, even when the reporter is disabled.
    const drain = new Writable({
      objectMode: true,
      write(_file, _encoding, callback) {
        filesProcessed++
        callback()
      },
    })

    await pipeline([source, rewriteKey, publish, ...reporters, drain])
    return { ...summarize(), status: 'success' }
  }
  catch (error) {
    return { ...summarize(), status: 'failed', error }
  }
}
