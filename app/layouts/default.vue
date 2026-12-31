<script setup lang="ts">
const { portfolio } = useAppConfig()
const links = [
  { label: 'Work', to: '#work' },
  { label: 'About', to: '#about' },
  { label: 'Services', to: '#services' },
  { label: 'Blog', to: portfolio.blog, external: true }
]
const menu = ref(false)
const title = 'Sean Merriam — Systems engineer and TDD consultant'
const description = 'Sean Merriam builds backend systems in Go, Erlang/OTP and Rust and helps teams adopt test-driven development.'
useHead({ htmlAttrs: { lang: 'en' }, link: [{ rel: 'icon', href: '/terminal.svg' }] })
useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
</script>

<template>
  <UApp>
    <UHeader
      id="top"
      v-model:open="menu"
      title="Sean Merriam"
      class="static border-0 bg-transparent"
      :ui="{ container: 'h-full', right: 'gap-1 sm:gap-4' }"
    >
      <template #left>
        <ULink
          to="#top"
          class="flex items-center gap-3 text-xl font-extrabold tracking-tight text-default"
          @click="menu = false"
        >
          <img
            src="/terminal.svg"
            alt=""
            width="44"
            height="38"
          >
          sean.dev
        </ULink>
      </template>
      <nav
        aria-label="Main"
        class="flex gap-10 font-semibold"
      >
        <ULink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="text-default hover:underline underline-offset-5"
        >
          {{ link.label }} <UIcon
            v-if="link.external"
            name="i-lucide-arrow-up-right"
            class="inline-block align-middle"
          />
        </ULink>
      </nav>
      <template #right>
        <UButton
          to="#contact"
          class="press compact"
          trailing-icon="i-lucide-arrow-up-right"
          @click="menu = false"
        >
          Let's talk
        </UButton>
      </template>
      <template #body>
        <nav
          aria-label="Mobile"
          class="grid gap-6 text-3xl font-bold"
        >
          <ULink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="text-default"
            @click="menu = false"
          >
            {{ link.label }} <UIcon
              v-if="link.external"
              name="i-lucide-arrow-up-right"
              class="inline-block align-middle"
            />
          </ULink>
        </nav>
      </template>
    </UHeader>
    <UMain>
      <slot />
    </UMain>
    <UFooter>
      <template #left>
        © {{ new Date().getFullYear() }} Sean Merriam
      </template>
      <template #right>
        <UButton
          to="#top"
          variant="link"
          color="neutral"
          trailing-icon="i-lucide-arrow-up"
        >
          Back to top
        </UButton>
      </template>
    </UFooter>
  </UApp>
</template>
