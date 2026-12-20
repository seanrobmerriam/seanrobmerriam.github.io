# Workspace guidelines

- Check Git status first. Ask whether to commit or discard pending changes. Use a clean feature worktree, commit regularly, open a PR and watch its status.
- Use pnpm from the workspace root with one lockfile. Keep documentation in docs/.
- Write TypeScript, use Tailwind CSS and prefer semantic HTML. Give generic elements identifying attributes.
- Use Nuxt UI in sean-web and Reka UI in development-portfolio. Store Nuxt styles in app/styles/.
- Keep sean-web layout assignments in nuxt.config.ts. Leave pages blank and layouts unimplemented until requested.
- Keep design-portfolio static. Use reusable Astro components with props and variants.
- Run pnpm typecheck and pnpm build before opening a PR.
