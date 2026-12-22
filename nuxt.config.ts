export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui'],
  devtools: { enabled: false },
  css: ['~/styles/main.css'],
  ui: {
    fonts: false,
    colorMode: false,
    eslint: {
      rules: {
        'no-unknown-classes': 'error',
        'no-conflicting-classes': 'error',
        'no-palette-colors': 'error'
      }
    }
  },
  routeRules: {
    '/': { prerender: true },
    '/about': { redirect: '/#about', prerender: true },
    '/work': { redirect: '/#work', prerender: true },
    '/services': { redirect: '/#services', prerender: true },
    '/contact': { redirect: '/#contact', prerender: true }
  },
  compatibilityDate: '2026-06-30',
  eslint: {
    config: {
      stylistic: { commaDangle: 'never', braceStyle: '1tbs' }
    }
  }
})
