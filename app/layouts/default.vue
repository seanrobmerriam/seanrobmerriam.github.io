<script setup lang="ts">
useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: 'en'
  }
})

const title = 'Nuxt Starter Template'
const description = 'A clean slate for your next Nuxt app. Everything you need to start, nothing you\'ll delete. Nuxt UI, Tailwind CSS, TypeScript and ESLint, configured and ready to go.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: 'https://ui.nuxt.com/assets/templates/nuxt/starter-light.png',
  twitterCard: 'summary_large_image'
})

const links = [{
  label: 'About',
  to: '/about'
}, {
  label: 'Work',
  to: '/work'
}, {
  label: 'Services',
  to: '/services'
}, {
  label: 'Contact',
  to: '/contact'
}]
</script>

<template>
  <UApp>
    <div class="flex flex-col min-h-screen">
      <UHeader :ui="{ root: 'border-transparent' }">
        <template #left>
          <NuxtLink to="/" class="focus-visible:outline-3 outline-primary/25 rounded-md p-1 -ms-1">
            <AppLogo class="w-auto h-6 shrink-0" />
          </NuxtLink>

          <TemplateMenu />
        </template>

        <template #right>
          <UButton v-for="link in links" :key="link.label" :to="link.to" :label="link.label" color="neutral"
            variant="ghost" class="hidden lg:inline-flex font-medium text-muted hover:text-highlighted" />

          <USeparator orientation="vertical" class="hidden lg:block h-5 mx-2" />

          <UButton to="https://github.com/nuxt-ui-templates/starter" target="_blank" icon="i-simple-icons-github"
            aria-label="GitHub" color="neutral" variant="ghost" />

          <UColorModeButton />
        </template>

        <template #body>
          <UNavigationMenu :items="links" orientation="vertical" class="-mx-2.5" />
        </template>
      </UHeader>

      <UMain class="flex-1 flex items-center min-h-0">
        <UPage class="w-full">
          <slot />
        </UPage>
      </UMain>

      <UFooter :ui="{ root: 'border-t border-muted', container: 'py-4 lg:py-4' }">
        <template #left>

        </template>

        <template #right>
          <p class="hidden lg:block text-[13px] text-dimmed">
            Built by
            <NuxtLink to="https://seanmerriam.com" target="_blank" class="font-medium text-toned">
              Sean Merriam
            </NuxtLink>
            · © {{ new Date().getFullYear() }}
          </p>
        </template>
      </UFooter>
    </div>
  </UApp>
</template>
