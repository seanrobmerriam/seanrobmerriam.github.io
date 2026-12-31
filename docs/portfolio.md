# Illustrated portfolio

The homepage combines work, services, about and contact sections. Keep sample work separate from real client claims. The visual direction draws on the terminal illustration at https://badsyntax.dev with a custom cat mascot, warm paper and screen-printed colors.

Run `pnpm install`, then `pnpm dev`. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm build` and `NITRO_PRESET=github_pages pnpm generate`. The existing Pages workflow publishes main.

## Editing the homepage

- Update GitHub and email in `app/app.config.ts`. The initial address and developer focus come from the public GitHub profile.
- Confirm availability and edit the introduction in `app/components/PortfolioHero.vue`.
- The Current Projects list in `app/components/CurrentProjects.vue` links to five GitHub repositories. Each entry has a name, a Lucide icon, a short type and a one-line description.
- The project cards in `app/components/RecentWork.vue` (the Recent Work section) list real work: the Production Ready Go book and the gowasm framework. Each object supplies the grid, list and project dialog, including its GitHub link. The illustrations are standalone SVGs in `public/` (`book.svg`, `wasm.svg`).
- At the top of Recent Work, the first Grit & Tide screenshot is a button that opens a slideover from the bottom of the screen with the full carousel. Both read the `gritAndTide` list in `app/components/RecentWork.vue`. The screenshots are WebP files in `public/work/grit-and-tide/`, 1100 pixels tall, each with a `-large` copy up to 2000 pixels tall that the slideover loads. Give each slide alt text and its width and height.
- Edit profile and contact copy in `app/pages/index.vue`, service details in `app/components/PortfolioServices.vue`, and the page title and description in `app/layouts/default.vue`.
- Change paper, ink, accent colors and typography in `app/styles/main.css`. Nuxt UI registers Tailwind automatically.
