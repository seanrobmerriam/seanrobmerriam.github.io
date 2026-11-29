# Sean Merriam’s portfolio

A Nuxt portfolio for my software projects and engineering writing. Page copy, projects, and articles live in `content/`. The site’s profile and social links are in `app/app.config.ts`.

```sh
pnpm install
pnpm dev
```

Run `pnpm lint` and `pnpm typecheck` to check the project, or `pnpm build` to create a production build.

## GitHub Pages

Set the publishing source to **GitHub Actions** in **Settings → Pages**. The workflow generates and deploys the static site on pushes to `main`. You can also run it manually from the Actions tab.
