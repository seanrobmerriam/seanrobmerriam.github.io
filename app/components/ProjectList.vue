<script setup lang="ts">
defineProps<{
  title?: string
}>()

const { data: projects } = await useAsyncData('projects', () => {
  return queryCollection('projects').order('date', 'DESC').all()
})
</script>

<template>
  <UPageSection
    v-if="!title || projects?.length"
    :title="title"
    :ui="{
      container: title ? 'pt-0! sm:gap-6 lg:gap-8' : 'pt-0!',
      title: 'text-left text-[2.5rem]/tight lg:text-4xl font-bold'
    }"
  >
    <Motion
      v-for="(project, index) in projects"
      :key="project.title"
      :initial="{ opacity: 0, transform: 'translateY(10px)' }"
      :while-in-view="{ opacity: 1, transform: 'translateY(0)' }"
      :transition="{ delay: 0.2 * index }"
      :in-view-options="{ once: true }"
    >
      <UPageCard
        :title="project.title"
        :description="project.description"
        :to="project.url"
        orientation="horizontal"
        variant="naked"
        :reverse="index % 2 === 1"
        class="group"
        :ui="{
          wrapper: 'max-sm:order-last'
        }"
      >
        <template #leading>
          <span class="text-sm text-muted">
            {{ new Date(project.date).getFullYear() }}
          </span>
        </template>
        <template #footer>
          <ULink
            :to="project.url"
            class="text-sm text-primary flex items-center"
          >
            View Project
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4 text-primary transition-all opacity-0 group-hover:translate-x-1 group-hover:opacity-100"
            />
          </ULink>
        </template>
        <img
          :src="project.image"
          :alt="project.title"
          class="aspect-[40/21] w-full rounded-lg object-cover"
        >
      </UPageCard>
    </Motion>
  </UPageSection>
</template>
