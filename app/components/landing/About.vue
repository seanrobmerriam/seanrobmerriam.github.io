<script setup lang="ts">
import type { IndexCollectionItem } from '@nuxt/content'

defineProps<{
  page: IndexCollectionItem
}>()
</script>

<template>
  <UPageSection
    :title="page.about.title"
    :description="page.about.description"
    :ui="{
      container: 'p-0!',
      title: 'text-center text-[2.5rem]/tight lg:text-5xl font-medium',
      description: 'mx-auto mt-3 max-w-prose text-center text-sm sm:text-base lg:text-sm text-muted'
    }"
  />
</template>

<style scoped>

</style>
