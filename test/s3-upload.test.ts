import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { Transform } from 'node:stream'
import { logger } from '@nuxt/kit'
import type { Nuxt } from '@nuxt/schema'
import awspublish from 'gulp-awspublish'
import { expect, it, vi } from 'vitest'
import { registerUploadHook } from '../src/hooks/upload'
import { uploadToS3 } from '../src/runtime/upload/s3'

function observeSimulatedUpload(publishError?: Error) {
  const keys: string[] = []
  const publishHeaders: unknown[] = []
  const requestS3 = vi.fn(() => {
    throw new Error('S3 requests are disabled in this test')
  })
  const create = awspublish.create
  const createPublisher = vi.spyOn(awspublish, 'create').mockImplementation((config) => {
    const publisher = create(config)
    publisher.client.headObject = requestS3
    publisher.client.putObject = requestS3

    const publish = publisher.publish.bind(publisher)
    publisher.publish = (headers: unknown, options: { simulate?: boolean }) => {
      expect(options).toMatchObject({ simulate: true })
      publishHeaders.push(headers)
      if (publishError) {
        return new Transform({
          objectMode: true,
          transform(_file, _encoding, callback) {
            callback(publishError)
          },
        })
      }
      const stream = publish(headers, options)
      stream.on('data', (file: { s3: { path: string } }) => keys.push(file.s3.path))
      return stream
    }

    return publisher
  })

  return { createPublisher, keys, publishHeaders, requestS3 }
}

it('uses the configured environment and version to build simulated S3 keys', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-'))
  const { createPublisher, keys, requestS3 } = observeSimulatedUpload()

  try {
    mkdirSync(join(rootDir, 'public', 'assets'), { recursive: true })
    writeFileSync(join(rootDir, 'public', 'index.html'), '<h1>Example</h1>')
    writeFileSync(join(rootDir, 'public', 'assets', 'app.js'), 'console.log("example")')
    writeFileSync(join(rootDir, 'version.json'), JSON.stringify({ version: 'build-42' }))
    const environments = {
      production: { enabled: true, region: 'eu-west-1', bucket: 'example-production' },
      staging: { enabled: true, region: 'us-east-1', bucket: 'example-staging' },
    }
    writeFileSync(join(rootDir, 'awspublish.config.cjs'), `module.exports = ${JSON.stringify(environments)}`)

    await uploadToS3({
      rootDir,
      sourceDir: 'public',
      environment: 'staging',
      keyPrefix: 'static/app',
      reporter: false,
      publish: { options: { simulate: true } },
    })

    expect(createPublisher).toHaveBeenCalledWith(expect.objectContaining({
      region: 'us-east-1',
      params: { Bucket: 'example-staging' },
    }))
    expect(keys.sort()).toEqual([
      'static/app/staging/build-42/assets/app.js',
      'static/app/staging/build-42/index.html',
    ])
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    createPublisher.mockRestore()
    rmSync(rootDir, { recursive: true, force: true })
  }
})

it('uses explicit S3 settings and a key prefix without configuration files', async () => {
  const sourceDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-direct-'))
  const { createPublisher, keys, publishHeaders, requestS3 } = observeSimulatedUpload()

  try {
    mkdirSync(join(sourceDir, 'assets'))
    writeFileSync(join(sourceDir, 'index.html'), '<h1>Example</h1>')
    writeFileSync(join(sourceDir, 'assets', 'app.js'), 'console.log("example")')

    const result = await uploadToS3({
      sourceDir,
      region: 'eu-west-1',
      bucket: 'example-direct',
      keyPrefix: 'static/direct',
      reporter: false,
      publish: {
        headers: { 'x-amz-acl': 'private', 'Content-MD5': 'example-md5' },
        options: { simulate: true },
      },
    })

    expect(createPublisher).toHaveBeenCalledWith(expect.objectContaining({
      region: 'eu-west-1',
      params: { Bucket: 'example-direct' },
    }))
    expect(keys.sort()).toEqual([
      'static/direct/assets/app.js',
      'static/direct/index.html',
    ])
    expect(publishHeaders.length).toBeGreaterThan(0)
    for (const headers of publishHeaders) {
      expect(headers).toEqual({ 'x-amz-acl': 'private', 'Content-MD5': 'example-md5' })
    }
    expect(result).toEqual({
      region: 'eu-west-1',
      bucket: 'example-direct',
      destination: 's3://example-direct/static/direct/',
      concurrency: 10,
      filesProcessed: 2,
      duration: expect.any(Number),
      durationFormatted: expect.stringMatching(/^\d{2,}m[0-5]\ds$/),
      status: 'success',
    })
    expect(Number.isFinite(result.duration)).toBe(true)
    expect(result.duration).toBeGreaterThanOrEqual(0)
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    createPublisher.mockRestore()
    rmSync(sourceDir, { recursive: true, force: true })
  }
})

it.each([
  {
    mode: 'excludes source maps by default',
    options: {},
    expectedKeys: ['assets/app.js', 'index.js'],
  },
  {
    mode: 'includes source maps with glob **',
    options: { glob: '**' },
    expectedKeys: ['assets/app.js', 'assets/app.js.map', 'index.js', 'index.js.map'],
  },
])('$mode', async ({ options, expectedKeys }) => {
  const sourceDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-glob-'))
  const { createPublisher, keys, requestS3 } = observeSimulatedUpload()

  try {
    mkdirSync(join(sourceDir, 'assets'))
    for (const filename of ['index.js', 'index.js.map', 'assets/app.js', 'assets/app.js.map']) {
      writeFileSync(join(sourceDir, filename), 'fixture')
    }

    const result = await uploadToS3({
      sourceDir,
      region: 'eu-west-1',
      bucket: 'example-glob',
      reporter: false,
      publish: { options: { simulate: true } },
      ...options,
    })

    expect(result).toMatchObject({ status: 'success', filesProcessed: expectedKeys.length })
    expect(keys.sort()).toEqual(expectedKeys)
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    createPublisher.mockRestore()
    rmSync(sourceDir, { recursive: true, force: true })
  }
})

it('formats 150000 milliseconds as 02m30s without changing the raw duration', async () => {
  const sourceDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-duration-'))
  const { createPublisher, requestS3 } = observeSimulatedUpload()
  const clock = vi.spyOn(performance, 'now')

  try {
    writeFileSync(join(sourceDir, 'index.html'), '<h1>Example</h1>')
    clock.mockReturnValueOnce(1234).mockReturnValue(151234)

    const result = await uploadToS3({
      sourceDir,
      region: 'eu-west-1',
      bucket: 'example-duration',
      reporter: false,
      publish: { options: { simulate: true } },
    })

    expect(result).toMatchObject({
      status: 'success',
      duration: 150000,
      durationFormatted: '02m30s',
    })
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    clock.mockRestore()
    createPublisher.mockRestore()
    rmSync(sourceDir, { recursive: true, force: true })
  }
})

it('returns a failed result with the original publish error', async () => {
  const sourceDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-failure-'))
  const publishError = new Error('Simulated publish failure')
  const { createPublisher, requestS3 } = observeSimulatedUpload(publishError)

  try {
    writeFileSync(join(sourceDir, 'index.html'), '<h1>Example</h1>')

    const result = await uploadToS3({
      sourceDir,
      region: 'eu-west-1',
      bucket: 'example-failure',
      concurrency: 1,
      reporter: false,
      publish: { options: { simulate: true } },
    })

    expect(result).toMatchObject({
      status: 'failed',
      destination: 's3://example-failure/',
      concurrency: 1,
      filesProcessed: 0,
    })
    expect(result.status === 'failed' ? result.error : undefined).toBe(publishError)
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    createPublisher.mockRestore()
    rmSync(sourceDir, { recursive: true, force: true })
  }
})

it.each(['success', 'failed'] as const)('logs a spaced simulation summary for %s', async (status) => {
  const rootDir = mkdtempSync(join(tmpdir(), 'nuxt-conf-s3-hook-'))
  const publishError = status === 'failed' ? new Error('Simulated hook publish failure') : undefined
  const { createPublisher, publishHeaders, requestS3 } = observeSimulatedUpload(publishError)
  const logCalls: [string, ...unknown[]][] = []
  const logSpies = (['start', 'log', 'success', 'error'] as const).map(method =>
    vi.spyOn(logger, method).mockImplementation((...args) => {
      logCalls.push([method, ...args])
    }),
  )

  try {
    const publicDir = join(rootDir, 'public')
    mkdirSync(publicDir)
    writeFileSync(join(publicDir, 'index.html'), '<h1>Example</h1>')
    writeFileSync(join(rootDir, 'version.json'), JSON.stringify({ version: 'build-42' }))
    writeFileSync(join(rootDir, 'awspublish.config.cjs'), 'module.exports = { staging: { enabled: true, region: "us-east-1", bucket: "example-staging" } }')

    const hookOnce = vi.fn<(name: string, callback: () => Promise<void>) => void>()
    const nitro = { options: { output: { publicDir } }, hooks: { hookOnce } }
    const hook = vi.fn<(name: string, callback: (instance: typeof nitro) => void) => void>()
    registerUploadHook({ options: { dev: false }, hook } as unknown as Nuxt, {
      rootDir,
      environment: 'staging',
      versionFileName: 'version.json',
      upload: {
        enabled: true,
        reporter: false,
        publish: {
          headers: { 'Cache-Control': 'max-age=60', 'x-amz-acl': 'private' },
          options: { simulate: true },
        },
      },
    })

    expect(hook).toHaveBeenCalledWith('nitro:init', expect.any(Function))
    hook.mock.calls[0]![1](nitro)
    expect(hookOnce).toHaveBeenCalledWith('compiled', expect.any(Function))
    const build = hookOnce.mock.calls[0]![1]()

    if (publishError) {
      await expect(build).rejects.toBe(publishError)
    }
    else {
      await expect(build).resolves.toBeUndefined()
    }

    expect(logCalls).toEqual([
      ['start', '[nuxt-conf] Starting S3 upload simulation [staging]'],
      ['log', ''],
      [publishError ? 'error' : 'success', expect.stringContaining(`[nuxt-conf] S3 simulation summary [staging]\n  Status:         ${status}`)],
      ['log', ''],
      publishError
        ? ['error', '[nuxt-conf] S3 upload simulation failed:', publishError]
        : ['success', '[nuxt-conf] S3 upload simulation complete [staging]'],
    ])
    expect(publishHeaders).toEqual([{ 'Cache-Control': 'max-age=60', 'x-amz-acl': 'private' }])
    expect(requestS3).not.toHaveBeenCalled()
  }
  finally {
    for (const spy of logSpies) spy.mockRestore()
    createPublisher.mockRestore()
    rmSync(rootDir, { recursive: true, force: true })
  }
})
