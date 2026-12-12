# Running the playground

From the repository root, run `pnpm dev:prepare` once, then `pnpm dev`. The page shows the resolved values and lets you expand the browser-visible `appConfig` and `runtimeConfig`.

| Command | What to inspect |
| --- | --- |
| `pnpm dev` | Development local, development and shared defaults, in descending priority. Expand `appConfig` to see the merged proxy rules for `/api3/**` and `/api2/**`. |
| `ENUM_KEY=foo pnpm dev` | The local layer overrides the development value `bar`. Check **Enum value**. |
| `NUXT_APP_ENV=ft pnpm dev` | The FT API, versioned CDN URL and Sentry release based on the CDN version. |
| `NUXT_APP_ENV=production pnpm dev` | Production settings plus the shared defaults. |
| `NUXT_APP_ENV=missing pnpm dev` | **Environment** shows `development` after fallback. |
| `PLAYGROUND_PRIVATE_KEYS=false pnpm dev` | The fixture fields `private` and `serviceToken` become public. `multiCache` stays private through its object marker. |
| `PLAYGROUND_PRIVATE_SNAPSHOT=true pnpm dev` | Inspect the local `playground/version.json` snapshot for private entries. |
| `pnpm dev:build:upload` | Nitro builds the FT assets and simulates the S3 upload. The terminal prints the destination, file count, concurrency and duration. |

The default private key `private` and the configured key `serviceToken` stay in the server runtime config. The default playground snapshot includes public configuration. Run `pnpm exec vitest run test/private-keys.test.ts` to check server injection and snapshot behavior.

`env.types.ts` defines the shared `NuxtConfEnvConfig` contract. Each environment file uses `satisfies Partial<NuxtConfEnvConfig>`. During preparation the module generates `.nuxt/nuxt-conf.d.ts` inside the playground. Without the contract the module infers types from the loaded layers.

`nuxt.config.ts` maps `proxy` and `multiCache` into Nuxt options and overrides `app.head.title` from `pageTitle`. Development and production use dated Sentry releases. FT uses the CDN version. For a local preview of an FT build with locally served assets, run `PLAYGROUND_CDN=false pnpm dev:build:upload`.

## Node helpers

Run `pnpm prepack` to build the package exports, then run these examples from the repository root in a Node ES module. The version helpers read the existing `playground/version.json`.

```ts
import { loadConfigSnapshot, loadSentryRelease, loadVersionFile } from 'nuxt-conf/version'

const options = { rootDir: 'playground' }
console.log(loadVersionFile('version.json', options).version)
console.log(loadSentryRelease('version.json', options))
console.log(Object.keys(loadConfigSnapshot('version.json', options)))
```

To repeat the FT simulation on an existing FT build, use the standalone S3 helper.

```ts
import { uploadToS3 } from 'nuxt-conf/upload/s3'

const result = await uploadToS3({
  rootDir: 'playground',
  sourceDir: '.output/public',
  environment: 'ft',
  keyPrefix: 'nuxt/mb',
  publish: { options: { simulate: true } },
  reporter: false,
})
console.log(result?.status, result?.destination, result?.filesProcessed)
```
