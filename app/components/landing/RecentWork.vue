<script setup lang="ts">
import type { WorkCollectionItem } from '@nuxt/content'

const { data: work } = await useAsyncData('recent-work', () => {
  return queryCollection('work').order('date', 'DESC').all()
})

const open = ref(false)
const active = ref<WorkCollectionItem>()
const current = ref(0)
const gallery = useTemplateRef('gallery')

function openGallery(project: WorkCollectionItem) {
  active.value = project
  current.value = 0
  open.value = true
}

function goTo(index: number) {
  gallery.value?.emblaApi?.scrollTo(index)
}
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
      :initial="{ opacity: 0, transform: 'translateY(10px)' }"
      :while-in-view="{ opacity: 1, transform: 'translateY(0)' }"
      :in-view-options="{ once: true }"
    >
      <UCarousel
        v-slot="{ item: project }"
        :items="work"
        :arrows="work.length > 1"
        :dots="work.length > 1"
        :prev="{ color: 'neutral', variant: 'subtle' }"
        :next="{ color: 'neutral', variant: 'subtle' }"
        aria-label="Recent work"
        :ui="{
          prev: 'sm:-start-12',
          next: 'sm:-end-12'
        }"
      >
        <article class="grid items-center gap-6 sm:grid-cols-2 sm:gap-10">
          <button
            type="button"
            class="group relative block overflow-hidden rounded-lg ring ring-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            :aria-label="`Open the ${project.title} gallery (${project.images.length} screenshots)`"
            @click="openGallery(project)"
          >
            <img
              :src="project.images[0].src"
              :alt="project.images[0].alt"
              width="5000"
              height="6140"
              decoding="async"
              class="aspect-[5000/6140] w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
            >
            <span class="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-md bg-default/80 px-3 py-2 text-sm font-medium text-highlighted backdrop-blur transition sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
              <UIcon
                name="i-lucide-images"
                class="size-4"
              />
              View gallery · {{ project.images.length }} screenshots
            </span>
          </button>

          <div class="flex flex-col gap-3">
            <span class="text-sm text-muted">
              {{ new Date(project.date).getFullYear() }}
            </span>
            <h3 class="font-display text-2xl font-semibold text-highlighted">
              {{ project.title }}
            </h3>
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
            <div class="mt-2 flex flex-wrap gap-4">
              <UButton
                label="View gallery"
                icon="i-lucide-images"
                color="neutral"
                variant="subtle"
                @click="openGallery(project)"
              />
              <UButton
                v-if="project.url"
                :to="project.url"
                target="_blank"
                label="Visit site"
                trailing-icon="i-lucide-arrow-up-right"
                variant="link"
              />
            </div>
          </div>
        </article>
      </UCarousel>
    </Motion>

    <UModal
      v-model:open="open"
      :title="active?.title"
      :description="active ? `${current + 1} / ${active.images.length} · ${active.images[current]?.alt}` : undefined"
      :ui="{
        content: 'max-w-5xl',
        description: 'line-clamp-1'
      }"
    >
      <template #body>
        <div
          v-if="active"
          class="flex flex-col gap-4"
        >
          <UCarousel
            ref="gallery"
            v-slot="{ item }"
            :items="active.images"
            :prev="{ color: 'neutral', variant: 'subtle' }"
            :next="{ color: 'neutral', variant: 'subtle' }"
            :aria-label="`${active.title} screenshots`"
            arrows
            :ui="{
              prev: 'start-2 sm:start-2',
              next: 'end-2 sm:end-2'
            }"
            @select="current = $event"
          >
            <img
              :src="item.src"
              :alt="item.alt"
              width="5000"
              height="6140"
              decoding="async"
              class="mx-auto max-h-[65vh] w-auto rounded-md object-contain"
            >
          </UCarousel>

          <div class="flex gap-2 overflow-x-auto pb-1">
            <button
              v-for="(image, index) in active.images"
              :key="image.src"
              type="button"
              :aria-label="`Show screenshot ${index + 1}`"
              :aria-current="index === current"
              class="shrink-0 overflow-hidden rounded opacity-50 ring-2 ring-transparent transition hover:opacity-100 focus-visible:outline-2 focus-visible:outline-primary aria-[current=true]:opacity-100 aria-[current=true]:ring-primary"
              @click="goTo(index)"
            >
              <img
                :src="image.src"
                alt=""
                width="5000"
                height="6140"
                loading="lazy"
                class="h-16 w-auto object-cover"
              >
            </button>
          </div>
        </div>
      </template>
    </UModal>
  </UPageSection>
</template>
