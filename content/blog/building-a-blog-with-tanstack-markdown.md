---
title: "Building a Blog with TanStack Markdown"
description: "A complete guide to building a blog on TanStack Markdown: parsing to a serializable document tree, rendering to HTML and React, caching parsed posts, syntax highlighting, and streaming AI output."
date: 2026-11-24
minRead: 12
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

## What You'll Build

TanStack Markdown is a small, synchronous Markdown parser and renderer with no runtime dependencies — roughly 5.2 KB gzipped for the parser and 7.0 KB for the HTML renderer. It's built for exactly one job: turning technical writing into a rendered document, predictably, with a small footprint.

What makes it interesting is its shape. Most Markdown libraries do `parse` → `render` in a single call. TanStack Markdown splits it, and treats the intermediate result — a plain, serializable document tree — as the durable artifact:

```ts
import { parseMarkdown } from '@tanstack/markdown/parser'
import { renderHtml } from '@tanstack/markdown/html'

const document = parseMarkdown(source)
const cached = JSON.stringify(document)
const html = renderHtml(document)
```

That one extra step is what makes it interesting for a blog. A parsed post becomes a JSON object you can cache, store, diff, and render through HTML, React, or something else later.

This tutorial builds a working blog around that model:

- A file-based content directory with frontmatter
- A build step that parses posts once and stores the document tree
- A route that renders a post from the cached tree
- Syntax highlighting with the separate `@tanstack/highlight` package
- The extensions that make technical content pleasant to write
- Streaming Markdown for AI-generated content

## Installing the Package

```bash
npm install @tanstack/markdown
```

The package uses explicit subpath exports so you import only the layer you need:

| Entry point | Contents |
| --- | --- |
| `@tanstack/markdown` | Parser, inline parser, HTML renderer, shared types |
| `@tanstack/markdown/parser` | `parseMarkdown` only |
| `@tanstack/markdown/html` | HTML rendering functions |
| `@tanstack/markdown/html/streaming` | Optional HTML rendering session |
| `@tanstack/markdown/react` | React component and rendering functions |
| `@tanstack/markdown/octane` | Octane component and descriptor rendering |
| `@tanstack/markdown/extensions/*` | Callouts, headings, tabs, autolinks, streaming, and more |

In application code, prefer the narrow entry points. Importing from the root pulls in the parser and the HTML renderer whether you need them or not.

## The Two-Layer Model

The fastest way to understand the library is to see that `renderHtml` accepts either source text or an already-parsed document:

```ts
import { renderHtml } from '@tanstack/markdown/html'

// One-shot: parse and render in a single call
const html = renderHtml(source)
```

That's the simple path, and it's fine for a page rendered once. But it means every render pays the parsing cost.

For a blog, where the same post might be rendered on every request, parse once and reuse:

```ts
import { parseMarkdown } from '@tanstack/markdown/parser'
import { renderHtml } from '@tanstack/markdown/html'

const document = parseMarkdown(source)
const html = renderHtml(document)
```

`parseMarkdown` returns plain objects and arrays. No class instances, no closures, no hidden state — which is exactly why the result can be `JSON.stringify`-ed, written to a file, stored in a database, or sent over the wire.

That property is the foundation for everything else in this tutorial.

### What the Parser Supports

It's worth being clear about the scope, because it differs from a general-purpose Markdown library. TanStack Markdown implements a documented **syntax profile** covering the constructs technical content actually uses: prose, links, images, tables, lists, footnotes, and code fences.

It deliberately does *not* implement every CommonMark edge case, does not evaluate MDX, and does not linkify URLs automatically. Compatibility is measured continuously so behavior can't regress silently.

If you're migrating an existing content corpus, read the syntax profile first. If your posts depend on obscure Markdown edge cases, test them early.

## Storing Posts and Metadata

Let's set up a content directory. Posts are Markdown files with YAML frontmatter:

```
content/
└── posts/
    ├── hello-world.md
    └── parsing-once.md
```

```md
---
title: Hello, world
description: The first post on this blog.
publishedAt: 2026-11-24
tags: ['meta', 'announcements']
---

Welcome to the blog. Here's what **Markdown** can do.
```

TanStack Markdown is a Markdown library, not a content framework — it doesn't parse frontmatter for you. That's fine, because it's a small problem to solve, and solving it explicitly means you control the format.

Write a loader that strips the frontmatter and parses the body:

```ts
// src/content/posts.ts
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseMarkdown } from '@tanstack/markdown/parser'

export interface PostMeta {
  slug: string
  title: string
  description: string
  publishedAt: string
  tags: string[]
}

export interface Post extends PostMeta {
  document: MarkdownDocument
}

const POSTS_DIR = join(process.cwd(), 'content/posts')

export async function loadPosts(): Promise<Post[]> {
  const files = await readdir(POSTS_DIR)

  const posts = await Promise.all(
    files
      .filter((file) => file.endsWith('.md'))
      .map(async (file) => {
        const raw = await readFile(join(POSTS_DIR, file), 'utf')
        const { frontmatter, body } = splitFrontmatter(raw)

        return {
          slug: file.replace(/\.md$/, ''),
          title: frontmatter.title,
          description: frontmatter.description,
          publishedAt: frontmatter.publishedAt,
          tags: frontmatter.tags ?? [],
          document: parseMarkdown(body),
        }
      }),
  )

  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}
```

A minimal frontmatter splitter is about fifteen lines:

```ts
export function splitFrontmatter(raw: string) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?/)

  if (!match) {
    return { frontmatter: {}, body: raw }
  }

  return {
    frontmatter: parseYaml(match[1]),
    body: raw.slice(match[0].length),
  }
}
```

Use a real YAML parser rather than hand-rolling one — `yaml` or `js-yaml` are both small and correct. The point of showing the splitter is that the *separation* of metadata from body is what lets you parse the body once and reuse it.

## Caching the Parsed Tree

Now the payoff. Parsing is pure CPU work with no I/O, and its output is deterministic for a given input. That means you can parse once and cache the result forever, keyed by content hash.

```ts
import { createHash } from 'node:crypto'
import { parseMarkdown } from '@tanstack/markdown/parser'

export function hashContent(content: string) {
  return createHash('sha256').update(content).digest('hex').slice(0, 16)
}

export async function getOrParsePost(slug: string) {
  const raw = await readFile(join(POSTS_DIR, `${slug}.md`), 'utf')
  const key = hashContent(raw)

  const cached = await cache.get(`post:${slug}:${key}`)
  if (cached) {
    return JSON.parse(cached)
  }

  const { frontmatter, body } = splitFrontmatter(raw)
  const document = parseMarkdown(body)

  await cache.set(`post:${slug}:${key}`, JSON.stringify(document))

  return document
}
```

Two design decisions worth calling out.

**The cache key includes the content hash.** If the post changes, the key changes, and the old entry is simply never read again. There's no invalidation logic to get wrong. You can expire old entries on whatever schedule your cache supports, or never expire them — they're small.

**You cache the document tree, not the rendered HTML.** The tree is renderer-agnostic. If you later want to serve React instead of HTML, or add a second output format, the cached artifact is already the right shape and you only pay for the render.

This is the structural difference from a blog that parses on every request: a popular post there re-pays the parse cost on every hit, and here it doesn't.

### Rendering From the Cache

```ts
import { renderHtml } from '@tanstack/markdown/html'

export async function renderPost(slug: string) {
  const document = await getOrParsePost(slug)
  return renderHtml(document)
}
```

And a route that uses it:

```ts
// src/routes/posts/[slug].ts
export async function GET({ params }: { params: { slug: string } }) {
  const html = await renderPost(params.slug)

  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${params.slug}</title>
  </head>
  <body>
    <article class="prose">${html}</article>
  </body>
</html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}
```

## Building the Post Index

A blog needs a list page, and that's where the document model pays off a second time. For an index you don't need rendered HTML — you need metadata and an excerpt.

An excerpt can be derived from the document tree instead of re-parsing the source, because the tree is plain data and walking it is trivial:

```ts
// The exact node shape is documented in the Document Model reference —
// adjust the field names below to match.
export function extractText(node: unknown): string {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(extractText).join(' ')
  if (node && typeof node === 'object') {
    const record = node as Record<string, unknown>
    if (typeof record.value === 'string') return record.value
    return extractText(record.children ?? [])
  }
  return ''
}

export function excerpt(document: MarkdownDocument, maxLength = 180) {
  const text = extractText(document).replace(/\s+/g, ' ').trim()
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text
}
```

Reading time is the same idea:

```ts
const words = extractText(document).split(/\s+/).filter(Boolean).length
const minutes = Math.max(1, Math.ceil(words / 220))
```

Compute both at parse time and store them alongside the document, rather than recomputing per request. They're derived metadata about the same artifact, so they belong with it:

```ts
const document = parseMarkdown(body)

await cache.set(`post:${slug}:${key}`, JSON.stringify({
  document,
  excerpt: excerpt(document),
  readingMinutes: Math.max(1, Math.ceil(extractText(document).split(/\s+/).length / 220)),
}))
```

The index page then becomes a straightforward query and map — no Markdown parsing involved at all:

```ts
const posts = await loadPosts()

return posts.map((post) => ({
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  publishedAt: post.publishedAt,
}))
```

## Rendering to React

If your blog is a React or TanStack Start application, the React renderer works synchronously during both server rendering and client navigation. That means content doesn't have to wait on a client effect to appear — the difference between a post that flashes empty and one that's just there.

```tsx
import { Markdown } from '@tanstack/markdown/react'

export function Article({ source }: { source: string }) {
  return (
    <article className="prose">
      <Markdown>{source}</Markdown>
    </article>
  )
}
```

The component accepts either a raw string or an already-parsed document:

```tsx
import { Markdown } from '@tanstack/markdown/react'

export function Article({ document }: { document: MarkdownDocument }) {
  return (
    <article className="prose">
      <Markdown>{document}</Markdown>
    </article>
  )
}
```

You can also replace intrinsic elements with your own components through a `components` prop:

```tsx
import { Markdown } from '@tanstack/markdown/react'
import { Link } from './Link'

<Markdown components={{ a: Link }}>{source}</Markdown>
```

That's the hook for internal links that use a client-side router, or for external links that need `target="_blank"` and `rel="noopener noreferrer"`.

### Heading Anchors

Headings receive stable, duplicate-safe IDs by default. Anchor links — the little `#` you click to copy a section link — are opt-in:

```ts
const html = renderHtml(source, {
  headingAnchors: {
    content: '#',
    className: 'heading-anchor',
  },
})
```

The `content` is the text of the generated link and `className` is applied to it, so you can style it to be invisible until the heading is hovered.

## Syntax Highlighting

Code highlighting is deliberately **not** part of the Markdown package. It's a separate library, `@tanstack/highlight`, and neither package imports the other. The boundary between them is an ordinary callback carrying code, language, and fence metadata.

```bash
npm install @tanstack/highlight
```

TanStack Markdown owns each `<pre><code>` tree and accepts trusted inner token markup through its highlighter callback, so you provide a highlighter that returns token markup rather than a whole code block:

```ts
import { createTanStackMarkdownHighlighter } from '@tanstack/highlight'

const highlighter = createTanStackMarkdownHighlighter({
  themes: ['github-light', 'github-dark'],
})
```

Register the languages you actually use, then pass the highlighter into the render options:

```ts
import { renderHtml } from '@tanstack/markdown/html'

const html = renderHtml(document, {
  highlighter,
})
```

The important detail from the docs: don't pass a high-level method that returns another code-block wrapper. The highlighter supplies token markup for the code block that TanStack Markdown already owns; wrapping it in a second `<pre>` produces nested elements and broken styles.

This separation is a feature. You can use TanStack Markdown without a highlighter in the bundle at all, and when you add one, it's a pluggable choice rather than a dependency you can't remove.

## Using Extensions

The core parser is deliberately small. Everything else lives in opt-in extension modules.

The most useful starting point is the docs preset, which composes several extensions together:

```ts
import { parseMarkdown } from '@tanstack/markdown/parser'
import { renderHtml } from '@tanstack/markdown/html'
import { docsMarkdownExtensions } from '@tanstack/markdown/extensions/docs'

const options = {
  extensions: docsMarkdownExtensions(),
}

const document = parseMarkdown(source, options)
const html = renderHtml(document, options)
```

Note that the same `options` object goes to both calls. The extensions affect parsing, so the parser needs to know about them, and the renderer needs them to render the resulting nodes correctly.

The docs preset adds callouts, heading collection, and TanStack-style comment components. The individual extensions are also available on their own:

- `@tanstack/markdown/extensions/autolinks` — links bare HTTP(S) URLs
- `@tanstack/markdown/extensions/callouts` — callout block syntax
- `@tanstack/markdown/extensions/tabs` — tabbed content
- `@tanstack/markdown/extensions/headings` — heading collection transform
- `@tanstack/markdown/extensions/comment-components` — comment-delimited component syntax
- `@tanstack/markdown/extensions/framework` — framework component transform
- `@tanstack/markdown/extensions/docs` — the composed preset

Autolinks are worth a note: linkification is **not** on by default. Turning it on changes how every bare URL in your content is treated, which is the kind of global behavior change worth opting into deliberately rather than discovering later.

## Streaming Markdown for AI Output

The streaming extension exists for a problem general-purpose Markdown libraries don't address: content that isn't finished yet.

```ts
import { parseMarkdown } from '@tanstack/markdown/parser'
import { streamingMarkdownExtension } from '@tanstack/markdown/extensions/streaming'

const options = {
  extensions: [streamingMarkdownExtension()],
}
```

The way it works is worth understanding, because it shapes how you write the consuming code. Each update **reparses the complete accumulated source** — there is no incremental parser state to corrupt — and the extension suppresses incomplete trailing block placeholders. A half-written code fence doesn't render as a broken code block; it renders as nothing until it's complete.

The cost is that each update is a full parse. The docs are explicit about the mitigation: batch updates for long responses or very frequent transport tokens. Don't reparse on every single token from a fast model; coalesce on a timer or a token-count threshold.

For a chat interface, that means:

```ts
let accumulated = ''
const options = { extensions: [streamingMarkdownExtension()] }

for await (const chunk of stream) {
  accumulated += chunk
  const document = parseMarkdown(accumulated, options)
  const html = renderHtml(document, options)
  updateMessage(html)
}
```

There is also an HTML rendering session available at `@tanstack/markdown/html/streaming` for cases where you want a renderer that maintains state across updates rather than re-rendering a full document each time.

## Common Mistakes

**Assuming it's full CommonMark or GFM.** It isn't. It implements a documented syntax profile. Tables, footnotes, and code fences are supported; obscure edge cases and automatic linkification are not. Read the syntax profile before migrating a large corpus.

**Enabling raw HTML without thinking about it.** Raw HTML is escaped by default, which is the right default. `allowHtml` turns that off, and executable URL protocols like `javascript:` are stripped from links and images regardless. If you enable raw HTML for embedded video or a specific embed, you own the sanitization consequences.

**Passing the highlighter the wrong shape.** The highlighter supplies token markup for a code block the Markdown renderer already owns. Returning a full `<pre>` element from the callback produces nested code blocks.

**Forgetting to pass `options` to both functions.** Extensions change the parse tree. Parsing with extensions and rendering without them (or the reverse) produces missing or malformed output.

**Parsing on every request.** It works, and for a small blog it may never matter. But the document tree is designed to be cached, and once you know that, parsing per request feels like an oversight.

**Using a content hash as the only cache key.** Include the slug *and* the hash. Otherwise a renamed post serves the previous post's content.

**Streaming on every token.** The streaming extension reparses the complete accumulated source each time. Batch your updates.

**Expecting the remark/rehype ecosystem.** TanStack Markdown ships its own parser, so remark and rehype plugins don't apply to it. If your pipeline depends on those plugins, you're not swapping in a lighter library — you're introducing a second Markdown system. The extension set covers a lot of ground, but it's a curated list, not an ecosystem.

## What You've Learned

TanStack Markdown is a small, focused library with an unusual and useful shape: parsing and rendering are separate, and the parsed document is a first-class, serializable artifact.

The core ideas:

- **Parse once, render many.** `parseMarkdown` returns plain data. Cache it, store it, render it through HTML, React, or Octane.
- **The document tree is the durable part.** It's what you cache, key by content hash, and reuse across renderers.
- **Safe defaults are the default.** Raw HTML is escaped and executable URL protocols are stripped. Enabling `allowHtml` is a decision with consequences, not a convenience toggle.
- **Highlighting is separable.** `@tanstack/highlight` talks to the Markdown renderer through a plain callback, so the highlighter is a pluggable choice rather than a bundled dependency.
- **Streaming reparses; it doesn't patch.** The extension suppresses incomplete trailing blocks by reparsing the accumulated source, so batch your updates.

And the trade-off worth naming plainly: a library with its own parser is a **replacement** for the remark ecosystem, not an addition to it. Before choosing it, check whether any part of your existing pipeline depends on remark or rehype plugins. If nothing does, you get a small dependency-free parser with a cacheable intermediate representation and a set of focused extensions — a good trade for technical content. If something does, the bundle-size win is likely much smaller than the byte count suggests.
