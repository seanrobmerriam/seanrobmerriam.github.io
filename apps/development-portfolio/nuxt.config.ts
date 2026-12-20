import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['reka-ui/nuxt'],
  css: ['~/styles/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
})
