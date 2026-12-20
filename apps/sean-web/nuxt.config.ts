const layouts = new Map([
  ['index', 'landing'],
  ['blog', 'blog'],
  ['blog-slug', 'blog-post'],
  ['services-slug', 'service-individual'],
])

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@nuxt/ui'],
  css: ['~/styles/main.css'],
  hooks: {
    'pages:extend'(pages) {
      for (const page of pages) {
        page.meta = { ...page.meta, layout: layouts.get(page.name ?? '') ?? 'default' }
      }
    },
  },
})
