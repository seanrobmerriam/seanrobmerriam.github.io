<script setup lang="ts">
const { portfolio } = useAppConfig()
const archive = portfolio.blog + '/blog/'
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
})

// Keep the static page useful offline and when the archive markup changes.
const posts = ref([
  {
    title: 'Add live queries and optimistic updates to a TanStack Query app',
    path: '/blog/add-live-queries-to-a-tanstack-query-app',
    date: '2026-12-22'
  },
  {
    title: 'Move a standalone Astro server into Docker',
    path: '/blog/build-an-astro-server-once-and-run-it-anywhere',
    date: '2026-12-22'
  },
  {
    title: 'Cache Astro blog pages and refresh one post by tag',
    path: '/blog/cache-server-rendered-astro-pages-and-clear-them-when-a-post-changes',
    date: '2026-12-22'
  }
])

onMounted(async () => {
  try {
    const html = await $fetch<string>(archive, { responseType: 'text', timeout: 5000, retry: 0 })
    const page = new DOMParser().parseFromString(html, 'text/html')
    const latest = Array.from(page.querySelectorAll('main article')).flatMap((article) => {
      const link = article.querySelector('a[href^="/blog/"]')
      const path = link?.getAttribute('href')
      const title = link?.getAttribute('aria-label')?.trim()
      const date = article.querySelector('time')?.dateTime.slice(0, 10)
      if (!path || !/^\/blog\/[\w-]+\/?$/.test(path) || !title || !date || Number.isNaN(Date.parse(date))) {
        return []
      }
      return [{ path, title, date }]
    })
    if (latest.length) posts.value = latest.slice(0, 3)
  } catch {
    // The bundled posts remain visible when the cross-origin request fails.
  }
})
</script>

<template>
  <section
    id="blog"
    class="block-section"
  >
    <header class="flex flex-wrap items-center justify-between gap-5 mb-6">
      <h2>Latest posts</h2>
      <UButton
        :to="archive"
        class="press compact"
        trailing-icon="i-lucide-arrow-up-right"
      >
        All posts on Badsyntax
      </UButton>
    </header>
    <ul class="divide-y divide-ink/25">
      <li
        v-for="post in posts"
        :key="post.path"
      >
        <ULink
          :to="portfolio.blog + post.path"
          class="group grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 py-5 text-default sm:grid-cols-[9rem_1fr_auto]"
        >
          <time
            :datetime="post.date"
            class="font-mono text-sm text-toned"
          >
            {{ dateFormat.format(new Date(post.date)) }}
          </time>
          <span class="col-start-1 text-xl font-bold tracking-tight group-hover:underline decoration-sun decoration-4 underline-offset-4 sm:col-start-auto sm:text-2xl">
            {{ post.title }}
          </span>
          <UIcon
            name="i-lucide-arrow-up-right"
            class="col-start-2 row-start-1 row-span-2 size-6 sm:col-start-3 sm:row-span-1"
          />
        </ULink>
      </li>
    </ul>
  </section>
</template>
