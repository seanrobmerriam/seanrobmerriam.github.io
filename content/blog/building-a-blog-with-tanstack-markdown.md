---
title: "Building a Blog with TanStack Markdown"
description: "Load Markdown posts, build a blog index, and render articles with TanStack Markdown’s React or HTML adapter."
date: 2026-11-24
minRead: 6
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

A blog index needs titles, dates, and short descriptions. The article page needs the whole document. Keeping those jobs separate makes it easy to ship a small index and gives you somewhere to cache parsed posts if you need it later.

TanStack Markdown handles the body. It parses Markdown into a serializable document tree, which you can hand to the React or HTML renderer. Frontmatter is a separate job. [TanStack Markdown overview](https://tanstack.com/markdown/latest/docs/overview)

## Load the posts on the server

This example reads local files in a Node runtime. Install the Markdown library and a YAML parser.

```sh
npm install @tanstack/markdown yaml
```

Put a post in `content/posts/hello-world.md`.

```md
---
title: Hello, world
publishedAt: '2026-11-24'
description: The first post on the blog.
---

## A small beginning

The body of the post goes here.
```

Read the directory, validate the metadata, and use the filename as the slug. Dates are strings in `YYYY-MM-DD` format, so a descending text sort puts the newest post first.

```ts
// posts.server.ts
import { readdir, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { parse } from 'yaml'

const postsDir = resolve('content/posts')

function readPost(raw: string, slug: string) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) throw new Error(`Missing frontmatter in ${slug}`)

  const meta = parse(match[1]) ?? {}
  const { title, publishedAt, description } = meta
  if (
    typeof title !== 'string' ||
    typeof description !== 'string' ||
    typeof publishedAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)
  ) {
    throw new Error(`Invalid frontmatter in ${slug}`)
  }

  const date = new Date(`${publishedAt}T00:00:00Z`)
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== publishedAt) {
    throw new Error(`Invalid publication date in ${slug}`)
  }

  return { slug, title, publishedAt, description, body: raw.slice(match[0].length) }
}

export async function loadPosts() {
  const files = await readdir(postsDir)
  const posts = await Promise.all(
    files.filter((file) => /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(file)).map(async (file) => {
      const raw = await readFile(join(postsDir, file), 'utf8')
      return readPost(raw, file.slice(0, -3))
    }),
  )
  return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}

export async function listPostSummaries() {
  const posts = await loadPosts()
  return posts.map(({ slug, title, publishedAt, description }) => ({
    slug, title, publishedAt, description,
  }))
}
```

The index can use `listPostSummaries()` as its data source. For an article, look up the requested slug in the loaded posts and let your router return a 404 if it’s missing. That keeps the set of readable articles limited to the files the loader found. For a static deployment or a runtime without access to the filesystem, run the loader at build time and package its output.

## Parse and render the body

The React component accepts source text or a document that you parsed earlier. Headings get IDs, and `headingAnchors` adds links to them. [TanStack Markdown’s React renderer](https://tanstack.com/markdown/latest/docs/guides/react)

```tsx
import type { MarkdownDocument } from '@tanstack/markdown'
import { Markdown } from '@tanstack/markdown/react'

export function Article({ body }: { body: string | MarkdownDocument }) {
  return (
    <article>
      <Markdown headingAnchors>{body}</Markdown>
    </article>
  )
}
```

For a small static blog, passing the source is usually all you need. To reuse a parsed document across builds or requests, use `parseMarkdown` and store the result. The same tree can also produce an HTML fragment for a feed or a static page.

```ts
import { parseMarkdown } from '@tanstack/markdown/parser'
import { renderHtml } from '@tanstack/markdown/html'

const document = parseMarkdown(post.body)
const html = renderHtml(document)
```

If you cache the tree, include a digest of the body plus a version for the parser and its extensions in the key. Identical bodies can share the same tree. If a cached value also contains metadata, include the inputs that affect that metadata as well. Keep parsing and rendering options consistent for extensions with hooks on both sides. [TanStack Markdown extensions](https://tanstack.com/markdown/latest/docs/guides/extensions)

## Add highlighting or streaming when the page needs it

The renderer already owns the surrounding code block. A highlighter supplies the inner token markup. TanStack Highlight’s `createTanStackMarkdownHighlighter` adapter takes a configured highlighter instance, and the Markdown renderer accepts the resulting callback. [Highlighting setup](https://tanstack.com/markdown/latest/docs/guides/syntax-highlighting)

For an AI transcript, pass the accumulated response text and the optional streaming extension. That profile handles incomplete trailing blocks, but it still parses the accumulated text on each update. Batch incoming tokens if the response is long or the transport sends them quickly. Regular blog posts can use the default parser. [AI streaming guide](https://tanstack.com/markdown/latest/docs/guides/ai-streaming)

Leave raw HTML disabled for untrusted content. The default renderer escapes it, and enabling HTML does not turn the renderer into a sanitizer. If you’re migrating an existing blog, check a few representative articles first. The library supports a documented Markdown profile and has its own extension system, so existing MDX, remark, and rehype pipelines need separate migration work. [Security defaults](https://tanstack.com/markdown/latest/docs/core-concepts/security) · [Markdown compatibility](https://tanstack.com/markdown/latest/docs/comparison)
