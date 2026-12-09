<script setup lang="ts">
const { data: work } = await useAsyncData('recent-work', () => {
  return queryCollection('work').order('date', 'DESC').all()
})
</script>

<template>
  <UPageSection
    v-if="work?.length"
    title="Recent Work"
    :ui="{
      container: 'pt-0! sm:gap-6 lg:gap-8',
      title: 'text-left text-[2.5rem]/tight lg:text-4xl font-bold'
    }"
  >
    <Motion
      v-for="project in work"
      :key="project.title"
      :initial="{ opacity: 0, transform: 'translateY(10px)' }"
      :while-in-view="{ opacity: 1, transform: 'translateY(0)' }"
      :in-view-options="{ once: true }"
      as="article"
      class="flex flex-col gap-12"
    >
      <UCarousel
        v-slot="{ item, index }"
        :items="project.images"
        :prev="{ color: 'neutral', variant: 'subtle' }"
        :next="{ color: 'neutral', variant: 'subtle' }"
        :aria-label="`${project.title} screenshots`"
        align="start"
        arrows
        dots
        :ui="{
          item: 'basis-full sm:basis-1/2',
          prev: 'sm:-start-12',
          next: 'sm:-end-12'
        }"
      >
        <img
          :src="item.src"
          :alt="item.alt"
          width="1634"
          height="2000"
          :loading="index < 2 ? 'eager' : 'lazy'"
          decoding="async"
          class="aspect-[1634/2000] w-full rounded-lg object-cover object-top ring ring-default"
        >
      </UCarousel>

      <div class="flex flex-col gap-3">
        <div class="flex items-baseline justify-between gap-4">
          <h3 class="font-display text-xl font-semibold text-highlighted">
            <ULink
              v-if="project.url"
              :to="project.url"
              target="_blank"
              class="hover:text-primary"
            >
              {{ project.title }}
            </ULink>
            <template v-else>
              {{ project.title }}
            </template>
          </h3>
          <span class="text-sm text-muted">
            {{ new Date(project.date).getFullYear() }}
          </span>
        </div>
        <p class="max-w-prose text-sm text-muted sm:text-base">
          {{ project.description }}
        </p>
        <div
          v-if="project.tags.length"
          class="flex flex-wrap gap-2"
        >
          <UBadge
            v-for="tag in project.tags"
            :key="tag"
            :label="tag"
            color="neutral"
            variant="subtle"
          />
        </div>
      </div>
    </Motion>
  </UPageSection>
</template>
