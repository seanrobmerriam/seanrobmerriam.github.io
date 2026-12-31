<script setup lang="ts">
const projects = [
  {
    name: 'butter',
    icon: 'i-lucide-layers',
    type: 'UI component library',
    description: 'Tailwind-styled components for React, Vue, Svelte, Solid, Qwik, Angular and Astro, written once and compiled to each framework.',
    link: 'https://github.com/seanrobmerriam/butter'
  },
  {
    name: 'voice-browser',
    icon: 'i-lucide-mic',
    type: 'JavaScript library',
    description: 'Drop-in voice control for any website. One script lets visitors scroll, navigate, click and search by speaking.',
    link: 'https://github.com/seanrobmerriam/voice-browser'
  },
  {
    name: 'rate-limiter',
    icon: 'i-lucide-gauge',
    type: 'Erlang/OTP API',
    description: 'A rate limiter API with a token bucket per key, kept on disk so a restart or a crash never hands out a fresh burst.',
    link: 'https://github.com/seanrobmerriam/rate-limiter'
  },
  {
    name: 'ledger-api',
    icon: 'i-lucide-scale',
    type: 'Go API',
    description: 'A double-entry ledger API with accounts, transfers, holds and idempotency keys, with money kept as integer minor units.',
    link: 'https://github.com/seanrobmerriam/ledger-api'
  },
  {
    name: 'freshfonts',
    icon: 'i-lucide-type',
    type: 'Web app',
    description: 'Self-hosted WOFF2 fonts and SVG icons with live previews and copyable embed snippets, built on TanStack Start.',
    link: 'https://github.com/seanrobmerriam/freshfonts'
  }
]
</script>

<template>
  <section
    id="projects"
    class="block-section"
  >
    <h2 class="mb-8">
      Current Projects
    </h2>
    <ul class="divide-y divide-ink">
      <li
        v-for="project in projects"
        :key="project.name"
      >
        <a
          :href="project.link"
          target="_blank"
          rel="noopener"
          class="group flex items-center gap-5 py-5"
        >
          <span
            class="flex size-20 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-sun shadow-[3px_3px_var(--color-ink)] transition group-hover:-translate-y-1"
            aria-hidden="true"
          >
            <UIcon
              :name="project.icon"
              class="size-9"
            />
          </span>
          <span class="grid grow gap-1">
            <span class="flex items-center justify-between gap-2 text-2xl font-bold tracking-tight">
              {{ project.name }}
              <UIcon
                name="i-lucide-arrow-up-right"
                class="shrink-0"
              />
            </span>
            <span class="text-muted">
              <span class="font-semibold text-default">{{ project.type }}.</span>
              {{ project.description }}
            </span>
            <span class="sr-only">(opens GitHub in a new tab)</span>
          </span>
        </a>
      </li>
    </ul>
  </section>
</template>
