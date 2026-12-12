<template>
  <main class="site-shell">
    <PlaygroundHero />
    <PlaygroundResolvedValues :app-config="appConfig" />
    <PlaygroundLiveObjects />
    <PlaygroundExamples />

    <footer class="site-footer">
      <span>nuxt-conf / playground</span>
      <a href="#top">Back to top ↑</a>
    </footer>
  </main>
</template>

<script lang="ts" setup>
import { useAppConfig } from '#imports'
import PlaygroundExamples from './components/PlaygroundExamples.vue'
import PlaygroundHero from './components/PlaygroundHero.vue'
import PlaygroundLiveObjects from './components/PlaygroundLiveObjects.vue'
import PlaygroundResolvedValues from './components/PlaygroundResolvedValues.vue'

const appConfig = useAppConfig()

console.log(appConfig.enumKey, appConfig.job_host_name)

if (import.meta.dev) {
  console.log(`[playground][${import.meta.server ? 'server' : 'client'}] appConfig:`, appConfig)
}
</script>
