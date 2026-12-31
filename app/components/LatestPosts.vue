<script setup lang="ts">
const { portfolio } = useAppConfig()
const archive = portfolio.blog + '/blog/'
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
})

// Keep the static page useful offline and when the archive markup changes.
const snapshot = [
  {
    title: 'A fast TypeScript comes with a new plugin trust model',
    path: '/blog/a-fast-typescript-comes-with-a-new-plugin-trust-model',
    date: '2026-12-25',
    cover: '/posts/plugin-trust.svg'
  },
  {
    title: 'Cloudflare now pays for the tools you build with',
    path: '/blog/cloudflare-now-pays-for-the-tools-you-build-with',
    date: '2026-12-25',
    cover: '/posts/cloud-funding.svg'
  },
  {
    title: 'Every framework is turning into Solid',
    path: '/blog/every-framework-is-turning-into-solid',
    date: '2026-12-25',
    cover: '/posts/signal-network.svg'
  }
]
const posts = ref(snapshot)

function postCover(path: string, article: Element) {
  const local = snapshot.find(post => post.path === path)?.cover
  if (local) return local

  const src = article.querySelector('img')?.getAttribute('src')
  return src && /^\/art\/[\w-]+\.(svg|webp|png|jpe?g)$/.test(src)
    ? portfolio.blog + src
    : '/computer.svg'
}

function fallbackCover(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  if (image.getAttribute('src') !== '/computer.svg') image.src = '/computer.svg'
}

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
      return [{ path, title, date, cover: postCover(path, article) }]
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
          class="group grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 py-6 text-default sm:grid-cols-[12rem_1fr_auto] sm:gap-x-7"
        >
          <img
            :src="post.cover"
            alt=""
            loading="lazy"
            width="400"
            height="200"
            class="col-span-2 mb-2 aspect-2/1 w-full rounded-xl border-2 border-ink object-contain transition-transform group-hover:-translate-y-1 sm:col-span-1 sm:row-span-2 sm:mb-0"
            @error="fallbackCover"
          >
          <time
            :datetime="post.date"
            class="font-mono text-sm text-toned sm:self-end"
          >
            {{ dateFormat.format(new Date(post.date)) }}
          </time>
          <span class="col-start-1 text-xl font-bold tracking-tight group-hover:underline decoration-sun decoration-4 underline-offset-4 sm:col-start-2 sm:self-start sm:text-2xl">
            {{ post.title }}
          </span>
          <UIcon
            name="i-lucide-arrow-up-right"
            class="col-start-2 row-start-2 row-span-2 size-6 sm:col-start-3 sm:row-start-1"
          />
        </ULink>
      </li>
    </ul>
  </section>
</template>
