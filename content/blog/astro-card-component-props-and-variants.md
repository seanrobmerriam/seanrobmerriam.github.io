---
title: "Building a Card Component in Astro With Props, Variants, and Slots"
description: "Build a task card in Astro with typed props, independent styles, and slots for caller-provided markup."
date: 2026-02-17
minRead: 5
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

The first version of a task card usually needs a title and a description. Then someone asks for a status badge, a way to flag urgent work, and a button that only appears on one screen. Here’s how I’d build that card so each new use has an obvious place to go.

## Set up the project

Create a minimal Astro project and add Tailwind 4. Keep the generated stylesheet and import it from your layout or page. [Tailwind in Astro](https://docs.astro.build/en/guides/styling/#tailwind)

```sh
npm create astro@latest task-board -- --template minimal
cd task-board
npx astro add tailwind
npm install clsx tailwind-merge
```

## Give status and priority their own props

A task can be urgent regardless of its status, so the card takes two independent props. Give each a default where you read `Astro.props`. The `satisfies Record<...>` checks make the tables exhaustive. If you add another status to the union, TypeScript will ask for a corresponding entry in the table. Run `npx astro check` to check component types. [Astro component props](https://docs.astro.build/en/basics/astro-components/#component-props)

```astro
---
// src/components/TaskCard.astro
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

type Status = 'todo' | 'in-progress' | 'done'
type Priority = 'low' | 'medium' | 'high'

interface Props {
  title: string
  description?: string
  status?: Status
  priority?: Priority
  class?: string
}

const {
  title,
  description,
  status = 'todo',
  priority = 'medium',
  class: className,
} = Astro.props

const statuses = {
  todo: { label: 'To do', style: 'bg-slate-100 text-slate-800' },
  'in-progress': { label: 'In progress', style: 'bg-blue-100 text-blue-800' },
  done: { label: 'Done', style: 'bg-green-100 text-green-800' },
} satisfies Record<Status, { label: string; style: string }>

const priorities = {
  low: 'border-slate-200',
  medium: 'border-amber-400',
  high: 'border-red-500',
} satisfies Record<Priority, string>
---

<article class={twMerge(clsx('rounded-lg border-l-4 p-4', priorities[priority], className))}>
  <header class="flex flex-wrap items-center gap-2">
    <h2 class="font-semibold">{title}</h2>
    <span class:list={['rounded-full px-2 py-1 text-xs', statuses[status].style]}>
      {statuses[status].label}
    </span>
  </header>

  {description && <p class="mt-2">{description}</p>}
  <slot />

  {Astro.slots.has('actions') && (
    <footer class="mt-4">
      <slot name="actions" />
    </footer>
  )}
</article>
```

I used `class:list` on the badge to compose its classes. The outer element also accepts caller overrides, so it uses `tailwind-merge`. If a page passes `p-8`, the merge removes the conflicting `p-4`. Simply listing both utilities leaves the result to the generated CSS cascade.

## Leave room for the caller’s markup

The card understands what a status is and decides how to label and style it. The caller knows where a “View task” link should go, so that markup belongs in a slot.

```astro
---
import TaskCard from '../components/TaskCard.astro'
import '../styles/global.css'
---

<TaskCard
  title="Update the onboarding guide"
  status="in-progress"
  priority="high"
  class="p-8"
>
  <p class="mt-2">The screenshots still show last quarter’s UI.</p>
  <a slot="actions" href="/tasks/onboarding" class="underline">View task</a>
</TaskCard>
```

Named slot content needs to be a direct child of the component. Put `slot="actions"` on the wrapper itself if you want to group several links. The `Astro.slots.has()` check keeps the footer out of cards that have no actions. If you want a default action instead, render the footer and put the default markup inside the named `<slot>`. An explicitly supplied slot takes its place. [Astro slots](https://docs.astro.build/en/basics/astro-components/#slots)

The card renders to HTML. The example link works as a link, and interactive controls can bring their own client-side script or hydrated component. That keeps the card responsible for laying out the task, while each screen decides what people can do with it.
