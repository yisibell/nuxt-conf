declare module 'gulp-awspublish' {
  import type { Transform } from 'node:stream'

  type S3UploadOptions = import('./runtime/upload/types').S3UploadOptions
  type S3UploadReporterOptions = import('./runtime/upload/types').S3UploadReporterOptions
  type PublishConfig = NonNullable<S3UploadOptions['publish']>

  interface PublisherConfig {
    region?: string
    params: { Bucket: string }
    credentials?: S3UploadOptions['credentials']
  }

  interface S3ObjectLocation {
    Bucket: string
    Key: string
  }

  interface Publisher {
    client: {
      headObject(params: S3ObjectLocation, callback: (error: Error | null, result?: { ETag?: string }) => void): void
      putObject(params: S3ObjectLocation & { Body: Buffer, [header: string]: unknown }, callback: (error: Error | null) => void): void
    }
    publish(headers?: PublishConfig['headers'], options?: PublishConfig['options']): Transform
  }

  const awspublish: {
    create(config: PublisherConfig, cacheOptions?: { cacheFileName?: string }): Publisher
    reporter(options?: S3UploadReporterOptions): Transform
  }

  export default awspublish
}
