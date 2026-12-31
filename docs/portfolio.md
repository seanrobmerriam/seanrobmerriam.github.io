# Illustrated portfolio

The homepage combines work, services, about and contact sections. Keep sample work separate from real client claims. The visual direction draws on the terminal illustration at https://badsyntax.dev with a custom cat mascot, warm paper and screen-printed colors.

Run `pnpm install`, then `pnpm dev`. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm build` and `NITRO_PRESET=github_pages pnpm generate`. The existing Pages workflow publishes main.

## Editing the homepage

- Update GitHub and email in `app/app.config.ts`. The initial address and developer focus come from the public GitHub profile.
- Confirm availability and edit the introduction in `app/components/PortfolioHero.vue`.
- Replace the three fictional examples in `app/components/SelectedWork.vue`. Each object supplies the grid, list and project dialog. The illustrations are standalone SVGs in `public/`.
- Edit profile and contact copy in `app/pages/index.vue` and service details in `app/components/PortfolioServices.vue`.
- Change paper, ink, accent colors and typography in `app/styles/main.css`. Nuxt UI registers Tailwind automatically.

## Blog

The Blog navigation link uses `portfolio.blog` in `app/app.config.ts`. On page load, `LatestPosts.vue` reads the first three article links and dates from the public Badsyntax blog archive. The static HTML includes a fallback snapshot. Refresh that array occasionally for visitors without JavaScript. If the archive changes its markup or stops allowing cross-origin requests, the snapshot remains visible.

Keep the three snapshot covers in `public/posts/` alongside their matching entries in `LatestPosts.vue`. These local files also work before a blog deployment. Other posts use the archive’s `/art/` images with the portfolio computer illustration as a fallback.
