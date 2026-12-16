/** Supported Sentry release formats. */
export type SentryReleaseMode = 'cdn-version' | 'sentry-release'

/** Formats a build timestamp as a UTC date with unpadded month and day. */
export const formatSentryReleaseDate = (timestamp: number) => {
  const date = new Date(timestamp)

  return [
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  ].join('.')
}

/**
 * Creates the Sentry release identifier for a build.
 *
 * @param mode Release format to use.
 * @param options Release generation options.
 * @param options.cdnVersion Resolved CDN version.
 * @param options.projectName Project identifier used in generated releases.
 * @param options.timestamp Build timestamp in milliseconds.
 * @returns The configured CDN version or a UTC release in `project@YYYY.M.D+HHmmss` format.
 */
export const createSentryRelease = (
  mode: SentryReleaseMode,
  {
    cdnVersion,
    projectName,
    timestamp,
  }: {
    cdnVersion: string
    projectName: string
    timestamp: number
  },
) => {
  if (mode === 'cdn-version') {
    return cdnVersion
  }

  const date = new Date(timestamp)
  const time = [date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()]
    .map(value => String(value).padStart(2, '0'))
    .join('')

  return `${projectName}@${formatSentryReleaseDate(timestamp)}+${time}`
}
