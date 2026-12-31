# Illustrated portfolio

The homepage combines work, services, about and contact sections. Keep sample work separate from real client claims. The visual direction draws on the terminal illustration at https://badsyntax.dev with a custom cat mascot, warm paper and screen-printed colors.

Run `pnpm install`, then `pnpm dev`. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm build` and `NITRO_PRESET=github_pages pnpm generate`. The existing Pages workflow publishes main.

## Editing the homepage

- Update GitHub and email in `app/app.config.ts`. The initial address and developer focus come from the public GitHub profile.
- Confirm availability and edit the introduction in `app/components/PortfolioHero.vue`.
- The project cards in `app/components/SelectedWork.vue` list real work: the Production Ready Go book and the gowasm framework. Each object supplies the grid, list and project dialog, including its GitHub link. The illustrations are standalone SVGs in `public/` (`book.svg`, `wasm.svg`).
- The Grit & Tide carousel at the top of Selected work reads the `gritAndTide` list in `app/components/SelectedWork.vue`. Its screenshots are WebP files in `public/work/grit-and-tide/`, 1100 pixels tall, each with a `-large` copy up to 2000 pixels tall that the lightbox loads when a slide is clicked. Give each slide alt text and its width and height.
- Edit profile and contact copy in `app/pages/index.vue`, service details in `app/components/PortfolioServices.vue`, and the page title and description in `app/layouts/default.vue`.
- Change paper, ink, accent colors and typography in `app/styles/main.css`. Nuxt UI registers Tailwind automatically.

## Blog

The Blog navigation link uses `portfolio.blog` in `app/app.config.ts`. On page load, `LatestPosts.vue` reads the first three article links and dates from the public Badsyntax blog archive. The static HTML includes a fallback snapshot. Refresh that array occasionally for visitors without JavaScript. If the archive changes its markup or stops allowing cross-origin requests, the snapshot remains visible.

Keep the three snapshot covers in `public/posts/` alongside their matching entries in `LatestPosts.vue`. These local files also work before a blog deployment. Other posts use the archive’s `/art/` images with the portfolio computer illustration as a fallback.
