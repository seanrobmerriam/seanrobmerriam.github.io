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
      title: 'text-left text-[2.5rem]/tight lg:text-6xl font-bold',
      description: 'mt-8 max-w-prose text-left text-sm sm:text-base lg:text-md text-muted'
    }"
  />
</template>

<style scoped>

</style>
