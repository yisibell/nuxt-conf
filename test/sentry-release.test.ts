import { describe, expect, it } from 'vitest'
import { createSentryRelease, formatSentryReleaseDate } from '../src/sentry/release'

describe('sentry release', () => {
  it('uses the CDN version in cdn-version mode', () => {
    expect(createSentryRelease('cdn-version', {
      cdnVersion: 'cdn-hash',
      projectName: 'project',
      timestamp: 0,
    })).toBe('cdn-hash')
  })

  it('creates a dated release with zero-padded UTC hours, minutes, and seconds', () => {
    const timestamp = Date.UTC(2026, 10, 12, 1, 2, 3, 123)

    expect(formatSentryReleaseDate(timestamp)).toBe('2026.11.12')
    expect(createSentryRelease('sentry-release', {
      cdnVersion: 'cdn-hash',
      projectName: 'project',
      timestamp,
    }))
      .toBe('project@2026.11.12+010203')
  })

  it('leaves single-digit months and days unpadded in the release version', () => {
    const timestamp = Date.UTC(2026, 0, 2, 1, 2, 3)

    expect(formatSentryReleaseDate(timestamp)).toBe('2026.1.2')
    expect(createSentryRelease('sentry-release', {
      cdnVersion: 'cdn-hash',
      projectName: 'project',
      timestamp,
    })).toBe('project@2026.1.2+010203')
  })
})
