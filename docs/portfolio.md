# Illustrated portfolio

The homepage combines work, services, about and contact sections. Keep sample work separate from real client claims. The visual direction draws on the terminal illustration at https://badsyntax.dev with a custom cat mascot, warm paper and screen-printed colors.

Run `pnpm install`, then `pnpm dev`. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm build` and `NITRO_PRESET=github_pages pnpm generate`. The existing Pages workflow publishes main.

## Editing the homepage

- Update GitHub and email in `app/app.config.ts`. The initial address and developer focus come from the public GitHub profile.
- Confirm availability and edit the introduction in `app/components/PortfolioHero.vue`.
- Replace the three fictional examples in `app/components/SelectedWork.vue`. Each object supplies the grid, list and project dialog. The illustrations are standalone SVGs in `public/`.
- The Grit & Tide carousel at the top of Selected work reads the `gritAndTide` list in `app/components/SelectedWork.vue`. Its screenshots are WebP files in `public/work/grit-and-tide/`, 1100 pixels tall. Give each slide alt text and its width and height.
- Edit profile and contact copy in `app/pages/index.vue` and service details in `app/components/PortfolioServices.vue`.
- Change paper, ink, accent colors and typography in `app/styles/main.css`. Nuxt UI registers Tailwind automatically.

## Blog

The Blog navigation link uses `portfolio.blog` in `app/app.config.ts`. On page load, `LatestPosts.vue` reads the first three article links and dates from the public Badsyntax blog archive. The static HTML includes a fallback snapshot. Refresh that array occasionally for visitors without JavaScript. If the archive changes its markup or stops allowing cross-origin requests, the snapshot remains visible.
