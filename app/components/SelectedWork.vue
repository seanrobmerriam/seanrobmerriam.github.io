<script setup lang="ts">
const list = ref(false)
const projects = [
  {
    name: 'Side B',
    art: '/tape.svg',
    type: 'Music discovery',
    stack: ['Nuxt', 'TypeScript', 'SQLite'],
    description: 'A mixtape builder for trading music with friends. Drag tracks into two timed sides, design the cover and share a listening link.'
  },
  {
    name: 'Lightbox',
    art: '/camera.svg',
    type: 'Photography portfolio',
    stack: ['Vue', 'Nuxt Image', 'Tailwind CSS'],
    description: 'A proofing gallery for independent photographers. Clients can compare shots at full size and send a shortlist without creating an account.'
  },
  {
    name: 'Pocket Arcade',
    art: '/game.svg',
    type: 'Browser games',
    stack: ['TypeScript', 'Canvas', 'Web Audio'],
    description: 'A collection of tiny browser games for short breaks. Switch between touch and keyboard controls and save high scores locally for offline play.'
  }
]
</script>

<template>
  <section
    id="work"
    class="block-section"
  >
    <header class="mb-8 flex justify-between items-center">
      <h2>Selected work</h2>
      <UFieldGroup
        aria-label="Work layout"
        class="rounded-lg border-2 border-ink overflow-hidden"
      >
        <UButton
          v-for="mode in ['Grid', 'List']"
          :key="mode"
          :aria-label="mode + ' view'"
          :aria-pressed="list === (mode === 'List')"
          :icon="mode === 'List' ? 'i-lucide-list' : 'i-lucide-layout-grid'"
          variant="ghost"
          class="p-2 text-default hover:bg-sun/50 aria-pressed:bg-sun rounded-none"
          size="xl"
          @click="list = mode === 'List'"
        />
      </UFieldGroup>
    </header>
    <ul :class="list ? 'divide-y divide-ink' : 'grid gap-7 md:grid-cols-3'">
      <li
        v-for="project in projects"
        :key="project.name"
      >
        <UModal
          :title="project.name"
          :description="project.type"
          :ui="{ content: 'border-2 border-ink rounded-2xl', title: 'text-2xl font-bold' }"
        >
          <button
            class="group w-full text-left cursor-pointer"
            :class="{ 'flex items-center gap-5 py-5': list }"
          >
            <img
              :src="project.art"
              alt=""
              class="rounded-xl border-2 border-ink transition group-hover:-translate-y-1 shadow-[3px_3px_var(--color-ink)]"
              :class="list ? 'w-20' : 'w-full'"
            >
            <span
              class="flex items-center justify-between grow gap-2 text-2xl font-bold tracking-tight"
              :class="{ 'mt-5': !list }"
            >
              {{ project.name }}
              <UIcon name="i-lucide-arrow-up-right" />
            </span>
            <span
              class="text-muted"
              :class="{ 'hidden sm:block': list }"
            >{{ project.type }}</span>
          </button>
          <template #body>
            <img
              :src="project.art"
              alt=""
              class="w-full rounded-xl"
            >
            <p class="my-5 text-lg">
              {{ project.description }}
            </p>
            <UBadge
              v-for="tool in project.stack"
              :key="tool"
              color="neutral"
              class="mr-2"
            >
              {{ tool }}
            </UBadge>
          </template>
        </UModal>
      </li>
    </ul>
  </section>
</template>
