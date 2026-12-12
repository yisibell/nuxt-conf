<template>
  <section
    class="content-section"
    aria-labelledby="resolved-config-heading"
  >
    <div class="section-heading">
      <h2 id="resolved-config-heading">
        Resolved <em>configuration</em>
      </h2>
    </div>

    <div class="config-panel">
      <dl class="config-summary">
        <div class="config-field">
          <dt>Environment</dt>
          <dd><span class="config-environment">{{ appConfig.NUXT_APP_ENV || 'Unknown' }}</span></dd>
        </div>
        <div class="config-field">
          <dt>Base API</dt>
          <dd><code>{{ appConfig.NUXT_APP_BASE_API || '—' }}</code></dd>
        </div>
        <div class="config-field">
          <dt>CDN version</dt>
          <dd><code>{{ appConfig.NUXT_APP_CDN_VERSION || '—' }}</code></dd>
        </div>
      </dl>

      <dl class="config-details">
        <div class="config-field">
          <dt>Enum value</dt>
          <dd><code>{{ appConfig.enumKey ?? '—' }}</code></dd>
        </div>
        <div class="config-field">
          <dt>Sentry release</dt>
          <dd>
            <code v-if="appConfig.NUXT_APP_SENTRY_RELEASE">{{ appConfig.NUXT_APP_SENTRY_RELEASE }}</code>
            <span
              v-else
              class="config-unset"
            >
              Not configured
            </span>
          </dd>
        </div>
        <div class="config-field">
          <dt>Resolved CDN URL</dt>
          <dd>
            <code v-if="appConfig.NUXT_APP_CDN_URL">{{ appConfig.NUXT_APP_CDN_URL }}</code>
            <span
              v-else
              class="config-unset"
            >
              Not configured
            </span>
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script lang="ts" setup>
defineProps<{
  appConfig: Record<string, unknown>
}>()
</script>
