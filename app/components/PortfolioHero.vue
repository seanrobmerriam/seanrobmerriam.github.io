<script setup lang="ts">
const { portfolio } = useAppConfig()
</script>

<template>
  <UPageHero
    orientation="horizontal"
    :ui="{ container: 'intro', title: 'name', description: 'summary', footer: 'mt-8', links: 'gap-4' }"
  >
    <template #headline>
      <p class="flex items-center gap-3 font-mono text-sm font-medium">
        <span
          class="status"
          aria-hidden="true"
        />
        Available for work
      </p>
    </template>
    <template #title>
      Sean<br>
      <span class="relative">Merriam<svg
        class="swash"
        viewBox="0 0 430 26"
        aria-hidden="true"
      ><path
        fill="currentColor"
        d="M3 19Q129 -10 420 7Q438 11 420 15Q213 6 11 26Q-4 26 3 19"
      /></svg></span><span class="period">.</span>
    </template>
    <template #description>
      I’m a <strong>systems engineer</strong> and test-driven development consultant. I build backends in Go, Erlang/OTP and Rust, and I help teams write the tests that make changing code safe.
    </template>
    <template #links>
      <UButton
        class="press"
        to="#work"
        trailing-icon="i-lucide-arrow-down"
      >
        View my work
      </UButton>
      <UButton
        class="press plain"
        :to="portfolio.github"
        target="_blank"
        icon="i-simple-icons-github"
        trailing-icon="i-lucide-arrow-up-right"
      >
        GitHub
      </UButton>
    </template>
    <figure class="machine">
      <img
        src="/computer.svg"
        fetchpriority="high"
        alt="A black cat naps on a golden computer displaying a terminal prompt"
      >
    </figure>
  </UPageHero>
</template>
