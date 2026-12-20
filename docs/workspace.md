# Personal sites

Use Node 24 LTS and pnpm 12.29.0. Run `pnpm install --frozen-lockfile` at the root, then `pnpm dev` for all sites or `pnpm --filter sean-web dev` for one. Run `pnpm typecheck` and `pnpm build` from the root.

| Package under apps/ | Development port | Framework |
| --- | --- | --- |
| sean-web | 3000 | Nuxt 4 and Nuxt UI |
| design-portfolio | 4321 | Astro 7, static output in dist/ |
| development-portfolio | 3001 | Nuxt 4 with Reka UI auto-imports |
| demo-sites | — | Reserved workspace package |

All sites use Tailwind CSS 4. Each Nuxt app generates types during installation.

## Personal site

The pages are empty main elements. The pages:extend hook in nuxt.config.ts sets route metadata. When layout files are added, wrap NuxtPage in NuxtLayout in app/app.vue to render them.

| Route | Layout |
| --- | --- |
| / | landing |
| /blog | blog |
| /blog/:slug | blog-post |
| /services/:slug | service-individual |
| All remaining pages | default |
