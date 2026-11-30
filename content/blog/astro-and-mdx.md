---
title: "Astro and MDX: Writing Content With Components in an Astro Site"
description: "A complete guide to MDX in Astro: installing the integration, using components in Markdown, passing data in and out, overriding elements globally, and choosing the right Markdown processor."
date: 2026-06-16
minRead: 12
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

## What You'll Build

Markdown is good at prose and bad at anything that needs structure in the middle of it. The moment a page needs a callout, a version table, or a chart sitting between two paragraphs, you're out of options: plain Markdown gives you raw HTML at best, and raw HTML gives you no way to reuse a component, no way to pass props, and no type checking.

MDX fixes that by letting you write JSX inside a Markdown document. This tutorial takes you from a plain Astro site to one with MDX content, covering:

- Installing the integration and understanding what actually changes
- Importing and using Astro components inside MDX files
- Passing data in through frontmatter and expressions
- Handing structured data back out with exports
- Overriding rendered elements globally so every post is styled consistently
- Understanding Astro's two Markdown processors and when to reach for remark and rehype

The example throughout is a documentation site for a small open-source library — the kind of content that mixes explanation with reference material.

## Installing the MDX Integration

Astro's MDX support is an integration, which means it's one command away:

```bash
npx astro add mdx
```

That installs `@astrojs/mdx` and registers it in your config:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
  integrations: [mdx()],
})
```

You now have two file types Astro will process as content: `.md` and `.mdx`. Everything else in Astro is unchanged — routes still come from `src/pages/`, layouts still work the same way, and the output is still HTML with no client-side runtime unless you ask for one.

Create a page to confirm it works:

```mdx
---
// src/pages/hello.mdx
title: Hello
---

# Hello, MDX

This page is written in **MDX**.
```

Visit `/hello` and you should see the heading and the bold text rendered.

## Markdown vs MDX: What Actually Changes

MDX is a superset of Markdown, so everything that works in Markdown works in MDX. The additions are threefold.

**Expressions.** Any JavaScript expression wrapped in braces is evaluated and rendered:

```mdx
The current version is {version}.
```

**Components.** You can import a component and use it with JSX syntax:

```mdx
import Callout from '../components/Callout.astro'

<Callout type="warning">
  The v1 configuration format was removed in 2.0.
</Callout>
```

**Exports.** A document can export values, which the importing page can then read.

The most important practical detail is what MDX *doesn't* cost you. In Astro, MDX compiles to Astro components — it does **not** require React, Vue, or Svelte. Astro v5 moved the JSX handling for MDX out of Astro's core and into the `@astrojs/mdx` package itself, but the compiled output is still an Astro component with zero client-side JavaScript. That's a meaningful difference from most other MDX setups, where MDX is a React feature and React comes along for the ride.

## Your First MDX File

A realistic documentation page in MDX looks like this:

```mdx
---
import Callout from '../components/Callout.astro'
import VersionTable from '../components/VersionTable.astro'

title: Installing the CLI
description: Get the CLI running on your machine.
supportedVersions: ['2.4', '2.3', '2.2']
---

## Requirements

The CLI requires Node.js 20 or later.

<Callout type="warning">
  Node 18 reached end of life in April 2025 and is no longer tested.
</Callout>

## Install

<VersionTable versions={frontmatter.supportedVersions} />
```

Three things are happening here.

**Frontmatter works exactly as it does in Markdown.** YAML at the top of the file, parsed before the content is processed. The MDX integration includes frontmatter support by default, so there's no extra configuration.

**Imported components are available in the body.** `Callout` and `VersionTable` are ordinary Astro components in `../components/`.

**Frontmatter values are reachable as `frontmatter`.** `frontmatter.supportedVersions` refers to the YAML block at the top of this same file. This is the mechanism that lets a document pull its own metadata into the content.

## Importing Components into MDX

Writing a component inline is the basic case. The next step is composing them: a component that accepts other components as children.

```astro
---
// src/components/Callout.astro
interface Props {
  type?: 'note' | 'warning' | 'danger'
  title?: string
}

const { type = 'note', title } = Astro.props

const styles = {
  note: 'border-sky-400 bg-sky-50',
  warning: 'border-amber-400 bg-amber-50',
  danger: 'border-red-400 bg-red-50',
} as const
---

<aside class:list={['rounded border-l-4 p-4', styles[type]]}>
  {title && <p class="font-semibold">{title}</p>}
  <div class="prose"><slot /></div>
</aside>
```

And here's the interesting part — using it from MDX:

```mdx
<Callout type="warning" title="Deprecated">
  The `config` command was replaced by `init`. See the [migration guide](/docs/migration).
</Callout>
```

Because MDX compiles to Astro components, a `Callout` written with slots and `Astro.props` works inside MDX with no special handling. There is no separate "MDX version" of the component.

### Multiple Blocks and Nested Content

Content inside a component in MDX is parsed as MDX, which means you can nest other components:

```mdx
<Callout type="note">
  <Callout type="warning">
    Nesting works, though you should probably stop at two levels.
  </Callout>
</Callout>
```

## Passing Data in With Expressions

Expressions are where MDX earns its keep for data-driven content. The `frontmatter` object is available inside the document, so a table can be generated from frontmatter:

```mdx
---
import VersionTable from '../components/VersionTable.astro'

supportedVersions:
  - version: '2.4'
    node: '20+'
    status: current
  - version: '2.3'
    node: '20+'
    status: maintenance
  - version: '2.2'
    node: '18+'
    status: end-of-life
---

## Compatibility

<VersionTable versions={frontmatter.supportedVersions} />
```

You can also compute values inline:

```mdx
import { estimateTokens } from '../lib/estimate'

This page is roughly {estimateTokens(rawContent)} tokens.
```

Expressions can appear anywhere inline content can — inside a paragraph, as an attribute value, or as the entire body of a component.

One rule to know: `{` starts an expression in MDX. If your prose legitimately contains a brace — a JSON example, a template placeholder — escape it or wrap it in backticks:

```mdx
Use `{"key": "value"}` for a JSON object.
```

Inline code is safe. A bare `{` in prose is not, and it'll be parsed as an expression and probably fail the build.

## Handing Data Back With Exports

Sometimes the page rendering a document needs information from the document. Exports make that possible.

```mdx
---
// src/pages/releases.mdx
title: Release notes
---

export const releases = [
  { version: '2.4.0', date: '2026-08-14', breaking: false },
  { version: '2.3.2', date: '2026-07-02', breaking: false },
  { version: '2.0.0', date: '2026-03-18', breaking: true },
]

export const latest = releases[0]
```

Importing a `.mdx` file gives you those exports alongside the rendered body:

```astro
---
// src/pages/index.astro
import ReleaseNotes, { releases, latest } from './releases.mdx'
---

<h1>Latest: {latest.version}</h1>

<ReleaseNotes />
```

The default export is the rendered document; named exports are whatever you declared. This is the mechanism for building things like a changelog index or a docs sidebar from content files.

## Using MDX in a Content Collection

Exports work well for a handful of hand-written pages. Once you have dozens of documents, you want a schema, validation, and a queryable store — and Astro's content collections are built for that. They work with MDX files as readily as with `.md`.

Define the collection:

```ts
// src/content.config.ts
import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().default(0),
    draft: z.boolean().default(false),
  }),
})

export const collections = { docs }
```

Then query it. The `render()` helper turns a collection entry into a renderable component, and it works identically for `.md` and `.mdx` entries:

```astro
---
// src/pages/docs/[...slug].astro
import { getCollection, render } from 'astro:content'

export async function getStaticPaths() {
  const docs = await getCollection('docs', ({ data }) => !data.draft)

  return docs.map((doc) => ({
    params: { slug: doc.id },
    props: { doc },
  }))
}

const { doc } = Astro.props
const { Content, headings } = await render(doc)
---

<article>
  <h1>{doc.data.title}</h1>
  <Content />
</article>
```

Because the schema validates frontmatter, `doc.data.title` is guaranteed to be a string. A malformed post fails at build time instead of rendering `undefined` into an `<h1>`.

The one thing to remember is that the `layout` frontmatter property is **not** special inside a collection entry. It only works for standalone pages under `src/pages/`. For collection entries, the layout comes from the page that renders them — the `article` wrapper above, or a layout component you wrap the entry in yourself.

## Overriding Elements Globally

Here's a feature that justifies MDX on its own for a documentation site: you can remap every rendered element to your own component, once, in configuration.

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import CustomHeading from './src/components/CustomHeading.astro'
import SmartLink from './src/components/SmartLink.astro'
import CodeBlock from './src/components/CodeBlock.astro'

export default defineConfig({
  integrations: [
    mdx({
      components: {
        h2: CustomHeading,
        h3: CustomHeading,
        a: SmartLink,
        pre: CodeBlock,
      },
    }),
  ],
})
```

Now every `##` heading in every `.mdx` file renders as your `CustomHeading`, with your anchor links, your styling, and your scroll-margin behavior. Every link becomes a `SmartLink` that can add `target="_blank"` for external URLs, and every code block becomes your syntax-highlighted `CodeBlock`.

The alternative — styling raw `<h2>` elements with CSS — works fine for appearance but can't add behavior. An anchor link with a copy button needs a component.

Note that this applies to MDX content. If your site also has plain `.md` files, you can apply the same overrides to them through the `markdown` configuration option, or convert the content that needs components to MDX.

## Styling the Rendered Output

MDX produces ordinary HTML elements — `<h2>`, `<p>`, `<pre>`, `<table>`. Styling them is a CSS problem, and there are two reasonable approaches.

**Style the elements.** The simplest option is a stylesheet scoped to your content wrapper:

```css
.prose h2 {
  margin-top: 2rem;
  font-size: 1.5rem;
  font-weight: 600;
}

.prose pre {
  overflow-x: auto;
  padding: 1rem;
  border-radius: 0.5rem;
  background: #0f172a;
  color: #e2e8f0;
}
```

**Use a typography plugin.** For a content-heavy site, `@tailwindcss/typography` gives you a well-designed `prose` class in one line, and you customize it with modifiers:

```html
<article class="prose prose-slate max-w-none prose-headings:scroll-mt-20">
  <Content />
</article>
```

The `prose-headings:scroll-mt-20` modifier is worth remembering — it adds top padding to headings so an anchor link doesn't land underneath a sticky header.

**Or replace the element.** If you need behavior rather than appearance — a copy button on code blocks, a heading with a clickable anchor, a table that scrolls on mobile — style the element *and* swap it for a component through the `components` option.

The practical rule: use CSS for anything that only looks different, and the `components` option for anything that *does* something. A heading that needs a clickable anchor is a component; a heading that just needs to be bigger is a CSS rule.

## Heading IDs and Tables of Contents

Astro injects an `id` attribute into every heading it renders, based on the heading text. That's what makes anchor links work out of the box: `#installing-the-cli` points at "Installing the CLI".

The `getHeadings()` utility gives you the structure:

```astro
---
import { getHeadings } from '../content/release-notes.mdx'

const headings = getHeadings()
---

<nav>
  <ul>
    {headings.map((h) => (
      <li><a href={`#${h.slug}`}>{h.text}</a></li>
    ))}
  </ul>
</nav>
```

Each heading has a `depth`, a `slug`, and `text`, so you can filter for `depth === 2` to build a two-level table of contents.

For content collections, the equivalent data comes from the collection entry itself:

```ts
import { getCollection, render } from 'astro:content'

const docs = await getCollection('docs')
const entry = docs.find((d) => d.id === 'installing')
const { Content, headings } = await render(entry)
```

## Choosing a Markdown Processor

This is the part that trips people up, and it's worth understanding because the default changed.

Astro used to process all Markdown with **remark and rehype**, the unified ecosystem. It now ships **Sätteri** as its default processor — a faster, dependency-light built-in — and the unified pipeline is available as an explicit opt-in.

That means: if you write a remark plugin and expect it to run, it may silently not run. The symptom is "my plugin doesn't do anything," not "you're on the wrong pipeline," which is exactly the kind of failure that eats an afternoon.

The fix is to configure the processor explicitly. Install the unified integration:

```bash
npx astro add markdown-remark
```

Then point the MDX integration at it:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import { unified } from '@astrojs/markdown-remark'
import remarkToc from 'remark-toc'
import remarkGfm from 'remark-gfm'

export default defineConfig({
  integrations: [
    mdx({
      processor: unified({
        remarkPlugins: [remarkGfm, [remarkToc, { heading: 'contents' }]],
      }),
    }),
  ],
})
```

You can also set the processor globally for `.md` files:

```js
export default defineConfig({
  markdown: {
    processor: unified({ remarkPlugins: [remarkGfm] }),
  },
})
```

Or run two different processors side by side — plain Markdown through Sätteri for speed, MDX through unified for the plugin ecosystem:

```js
export default defineConfig({
  markdown: {
    processor: unified({ remarkPlugins: [remarkGfm] }),
  },
  integrations: [
    mdx({
      processor: unified({
        remarkPlugins: [[remarkToc, { heading: 'contents' }]],
      }),
    }),
  ],
})
```

## Adding remark and rehype Plugins

Once you're on the unified processor, the plugin ecosystem is available. Remark plugins operate on the Markdown syntax tree before it becomes HTML; rehype plugins operate on the HTML syntax tree after.

A table of contents is the most common example:

```js
import { unified } from '@astrojs/markdown-remark'
import remarkToc from 'remark-toc'

mdx({
  processor: unified({
    remarkPlugins: [[remarkToc, { heading: 'contents' }]],
  }),
})
```

That inserts a "contents" heading followed by a list of links at the position you specify.

For sanitization, reach for a rehype plugin:

```js
import rehypeSanitize from 'rehype-sanitize'

mdx({
  processor: unified({
    rehypePlugins: [rehypeSanitize],
  }),
})
```

And for heading anchors, Astro exposes its own plugin so custom rehype plugins can see the IDs Astro generated:

```js
import { rehypeHeadingIds } from '@astrojs/markdown-remark'
```

The MDX integration inherits your `markdown` configuration by default. When you set `processor` on the MDX integration, you're overriding that inheritance for MDX files only — which is usually what you want, but worth being explicit about.

## Common Mistakes

**Forgetting that MDX is not Markdown.** A bare `{` in prose is parsed as an expression. Use inline code or escape it.

**Assuming the component needs to be an MDX component.** Because MDX compiles to Astro components in Astro, a regular `.astro` file works inside MDX with slots, directives, and `Astro.props` intact. There's no need for a parallel component library.

**Expecting remark plugins to run without configuring the processor.** The single most common MDX problem. Check which processor is active before debugging the plugin.

**Using the `layout` frontmatter property in a content collection.** The `layout` property is a convenience for standalone pages in `src/pages/`. Inside a content collection entry it is not special — the layout comes from the renderer you call (`render(entry)`), not from frontmatter.

**Confusing exports with frontmatter.** Frontmatter is metadata in YAML. Exports are JavaScript values you write with the `export` keyword. A frontmatter value is reachable as `frontmatter.version`; an export is imported by name.

**Forgetting that MDX files need a layout.** A `.mdx` page in `src/pages/` doesn't automatically get your site's HTML shell. Either add the `layout` frontmatter property or wrap the page yourself:

```mdx
---
layout: ../layouts/DocsLayout.astro
---
```

**Adding MDX for content that doesn't need it.** MDX adds a build step and a second failure mode to every document. If your content is prose with the occasional inline link, plain Markdown is the better tool. Use MDX where there's genuine structure to interleave.

## What You've Learned

MDX is a superset of Markdown that adds expressions, components, and exports, and in Astro it costs you nothing at runtime — the output is still static HTML with no framework payload.

The things worth remembering:

- **Astro components work inside MDX unchanged.** MDX compiles to Astro components, so there's one component system, not two.
- **The `components` option is the highest-leverage feature.** Mapping `h2` and `a` to your own components once gives every document consistent structure and behavior.
- **Frontmatter flows in, exports flow out.** Use frontmatter for metadata a document needs, exports for data a page needs.
- **The Markdown processor is a choice now.** Sätteri is the default; unified is opt-in via `processor: unified(...)`. Configure it explicitly rather than assuming remark is running.
- **MDX has an authoring cost.** Every content author now works in a superset of Markdown, and mistakes in that superset break the build instead of rendering as odd-looking text.

The last point is the one to weigh before committing. Reach for MDX where documents genuinely need structure interleaved with prose, and keep plain Markdown for everything else. Most content never needs the more complicated surface.
