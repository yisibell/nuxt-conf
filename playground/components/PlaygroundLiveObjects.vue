<template>
  <section
    class="content-section"
    aria-labelledby="config-visibility-heading"
  >
    <div class="section-heading">
      <h2 id="config-visibility-heading">
        Config <em>visibility</em>
      </h2>
      <p>Open the browser-visible configuration to check which fields Nuxt exposes.</p>
    </div>

    <div class="inspector-grid">
      <details class="inspector-card">
        <summary>appConfig</summary>
        <pre>{{ JSON.stringify(appConfig, null, 2) }}</pre>
      </details>
      <details class="inspector-card">
        <summary>Browser runtimeConfig</summary>
        <pre>{{ JSON.stringify({ app: runtimeConfig.app, public: runtimeConfig.public }, null, 2) }}</pre>
      </details>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useAppConfig, useRuntimeConfig } from '#imports'

const appConfig = useAppConfig()
const runtimeConfig = useRuntimeConfig()
</script>
