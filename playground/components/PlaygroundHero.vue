<template>
  <section
    id="top"
    class="hero-section"
  >
    <div class="hero-grid" />
    <header class="topbar">
      <div class="brand-lockup">
        <span class="brand-mark">N</span>
        <span>nuxt-conf</span>
      </div>
      <nav aria-label="Playground sections">
        <a href="#resolved-config-heading">Configuration</a>
        <a href="#examples">Examples</a>
      </nav>
    </header>

    <div class="hero-content">
      <div class="hero-copy">
        <h1>Nuxt config<br><em>playground.</em></h1>
        <p class="hero-description">
          Explore the configuration loaded by Nuxt and try the same examples in your local build.
        </p>
        <div class="hero-actions">
          <a
            class="hero-chip"
            href="#resolved-config-heading"
          >Inspect configuration ↓</a>
        </div>
      </div>

      <div class="hero-terminal">
        <div class="terminal-bar">
          <span><i /><i /><i /></span>
          <code>config/env/env.development.ts</code>
        </div>
        <pre><span class="syntax-key">export default</span> {
  <span class="syntax-prop">NUXT_APP_ENV</span>: <span class="syntax-string">'development'</span>,
  <span class="syntax-prop">NUXT_APP_BASE_API</span>: <span class="syntax-string">'/api'</span>,
  <span class="syntax-prop">private</span>: {
    <span class="syntax-prop">sentry</span>: {
      <span class="syntax-prop">authToken</span>: <span class="syntax-string">'example-token'</span>,
    },
  },
}</pre>
        <div class="terminal-footer">
          <span><code>privateKeys</code> defaults to <code>['private']</code></span>
        </div>
      </div>
    </div>
  </section>
</template>
