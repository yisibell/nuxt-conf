<template>
  <section
    id="examples"
    class="content-section examples-section"
    aria-labelledby="examples-heading"
  >
    <div class="section-heading">
      <h2 id="examples-heading">
        Try the <em>examples</em>
      </h2>
      <p>Run these commands from the repository root.</p>
    </div>

    <div class="examples-list">
      <article class="example">
        <h3>Environment layers</h3>
        <div>
          <p><code>ENUM_KEY=foo pnpm dev</code> sets the enum to <code>foo</code> through the local layer.</p>
          <p><code>NUXT_APP_ENV=missing pnpm dev</code> falls back to development.</p>
          <p><code>NUXT_APP_ENV=ft pnpm dev</code> uses the FT configuration and its CDN version for the Sentry release.</p>
        </div>
      </article>
      <article class="example">
        <h3>Private fields</h3>
        <div>
          <p>The playground adds <code>serviceToken</code> to the default private key <code>private</code>.</p>
          <p><code>PLAYGROUND_PRIVATE_KEYS=false pnpm dev</code> exposes both sample fields in <code>appConfig</code>. The <code>multiCache</code> object stays private through <code>private: true</code>.</p>
          <p><code>PLAYGROUND_PRIVATE_SNAPSHOT=true pnpm dev</code> includes private fields in the local <code>playground/version.json</code>.</p>
        </div>
      </article>
      <article class="example">
        <h3>Build and upload</h3>
        <div>
          <p><code>pnpm dev:build</code> writes the version, Sentry release and public config snapshot to <code>playground/version.json</code>.</p>
          <p><code>pnpm dev:build:upload</code> builds for FT and prints the S3 simulation result in the terminal.</p>
        </div>
      </article>
    </div>
  </section>
</template>
