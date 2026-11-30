---
title: "Building a Card Component in Astro With Props, Variants, and Slots"
description: "A step-by-step guide to designing an Astro card component: a typed props contract, variant styles that don't turn into boolean soup, and slots for content the component shouldn't own."
date: 2026-02-17
minRead: 12
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

## What You'll Build

A card is one of the most common components in any interface, and one of the easiest to design badly. The first version always looks fine. The trouble starts when a second layout appears, then a third, and the component slowly accumulates optional booleans and undocumented string fields until nobody can predict what it renders.

This tutorial builds a card component in Astro from scratch, treating it as what it actually is: a **published contract** between the component and the people who use it. By the end you'll have a card with:

- A typed props interface that the editor enforces
- Two independent visual axes (status and priority) that don't multiply into a combinatorial mess
- Slots for content the caller owns, and props for data the component understands
- A `class` escape hatch that resolves Tailwind conflicts instead of fighting them

The example is a task card — the kind of thing you'd find on a kanban board or a project dashboard. The specifics don't matter; the patterns transfer to any card-like component.

## Setting Up the Project

Start with a fresh Astro project and add Tailwind:

```bash
npm create astro@latest task-board -- --template minimal
cd task-board
npm install
npx astro add tailwind
```

The Tailwind integration installs the Vite plugin and a global stylesheet. Depending on the version, you may need to confirm two files look like this:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
})
```

```css
/* src/styles/global.css */
@import "tailwindcss";
```

Make sure that stylesheet is imported by your base layout so the utility classes are available on every page:

```astro
---
// src/layouts/Base.astro
import '../styles/global.css'
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Task board</title>
  </head>
  <body>
    <slot />
  </body>
</html>
```

Create the component directory and an empty component to start:

```bash
mkdir -p src/components src/lib
```

Astro components are `.astro` files. They render to HTML at build time (or on demand, if you use on-demand rendering) and ship zero JavaScript unless you explicitly add a client-side script or hydrate a framework component. Everything in this tutorial stays on that side of the line.

## Starting With the Props Contract

The single most valuable thing you can do for a component is decide up front what it accepts. In Astro, you declare that with a `Props` interface in the component's frontmatter, and the Astro language tooling picks it up automatically — `Astro.props` becomes fully typed, and a typo'd prop name shows up as an editor squiggle rather than an `undefined` at runtime.

```astro
---
// src/components/TaskCard.astro
interface Props {
  title: string
  description?: string
  status?: 'todo' | 'in-progress' | 'done'
  priority?: 'low' | 'medium' | 'high'
  dueDate?: Date
  href?: string
}

const {
  title,
  description,
  status = 'todo',
  priority = 'medium',
  dueDate,
  href,
} = Astro.props
---

<article>
  <h3>{title}</h3>
  {description && <p>{description}</p>}
</article>
```

Two things are happening in that interface, and they're worth separating.

**Required versus optional is a design decision.** `title` is required because a card without a title is meaningless. `description` is optional because plenty of cards are just a title and a status. Every time you mark a field optional, you're asserting that the component renders correctly without it — and the component has to have a defined answer for what "correctly without it" means. That answer is the default value in the destructuring: `status = 'todo'`.

**Union types close the set of legal values.** `status?: 'todo' | 'in-progress' | 'done'` means the editor rejects `status="in progress"`, `status="pending"`, and `status={undefined}` before the code ever runs. Compare that to `status?: string`, which accepts every typo and defers the failure to a runtime lookup that returns `undefined` and renders a card with no badge at all.

Now render it and see the typing work:

```astro
---
// src/pages/index.astro
import TaskCard from '../components/TaskCard.astro'
---

<TaskCard
  title="Fix the login redirect"
  description="After SSO the callback drops the returnTo param."
  status="in-progress"
  priority="high"
/>
```

Delete the `priority` line and try `status="in-progress"` with a typo. Your editor will flag it. That's the entire point of the interface.

## Default Values and Optional Props

Defaults in the destructuring do more than avoid `undefined` checks scattered through the template. They establish a single place where the component decides what "not provided" means, and they let the rest of the template treat every prop as present:

```astro
---
const { title, description, status = 'todo', priority = 'medium' } = Astro.props
---

<span>{status}</span>
```

That `<span>` is safe. Without the default you'd be writing `{status ?? 'todo'}` in every single place you used it, and every one of those places would be a chance to make a different decision.

Defaults also make the props easier to document. Looking at the destructuring block, you can see the component's entire default behavior at a glance: no status means `todo`, no priority means `medium`. A reader doesn't have to search the template to find out.

One thing to avoid: using a default that hides a mistake. If a caller passes `status={undefined}` explicitly because they computed it from a lookup that missed, a default silently turns that into `todo` rather than surfacing the miss. If that's a real possibility in your app, make the field required and let the caller decide.

## Building the First Variant

A "variant" is a visual style the component can be rendered in. The naive way to build them is as a pile of booleans — `isFeatured`, `isCompact`, `hasBorder`, `showStatus`. Resist that. Each boolean is a separate piece of state, and every combination of them has to mean something. The moment you have `isFeatured` and `isCompact` both true, your component is responsible for deciding what that looks like, and the answer is buried in a chain of `&&` expressions.

Instead, use a lookup table keyed by the variant name:

```astro
---
// src/components/TaskCard.astro
const statusStyles = {
  todo: 'bg-slate-100 text-slate-700',
  'in-progress': 'bg-blue-100 text-blue-700',
  done: 'bg-green-100 text-green-700',
} as const

const priorityStyles = {
  low: 'border-l-slate-300',
  medium: 'border-l-amber-400',
  high: 'border-l-red-500',
} as const
---

<article class="rounded-lg border bg-white p-4">
  <span class={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
    {status}
  </span>
  <h3 class="mt-2 font-semibold">{title}</h3>
</article>
```

Three details in that code are doing real work.

**The `as const` on each lookup.** Without it, TypeScript widens the object's values to `string`, and `statusStyles[status]` type-checks against any string — you lose the connection between the `status` prop's union type and the styles you defined. With `as const`, the object keeps its literal types, so if you ever add a fourth status to the prop type and forget to add a style for it, the compiler points at the lookup and tells you so. Without `as const`, that mistake becomes an `undefined` class name at runtime and a card with an unstyled badge.

**The hyphenated key.** `'in-progress'` needs quotes because it's not a valid identifier. This is a good default: write variant names the way they read in the markup, and the prop value and the style key are the same string.

**Separate lookups for separate axes.** Notice there are two tables — one for status, one for priority — rather than one big `variant` prop. This matters more than it first appears.

If you collapsed both into a single prop, you'd need values like `todo-low`, `todo-medium`, `todo-high`, `in-progress-low`, and so on. Three statuses times three priorities is nine variants, and each new axis multiplies the list. You'd also lose the ability to say "medium priority, in progress" without knowing the exact combination string. With two independent props, every combination is expressible and no combination needs its own style rule. **Use one prop per independent axis.** Reach for a single combined `variant` only when the axes are genuinely mutually exclusive — "tabs" versus "cards" versus "list" is one axis, not two.

## Conditional Classes With class:list

The template above builds its class string with a template literal. That works, but it gets unwieldy fast and it's easy to lose a space. Astro provides a `class:list` directive for exactly this, and it accepts an array with objects for conditions:

```astro
<article
  class:list={[
    'rounded-lg border bg-white p-4',
    priorityStyles[priority],
    status === 'done' && 'opacity-70',
    dueDate && 'border-t-2 border-t-blue-200',
  ]}
>
  <span
    class:list={[
      'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
      statusStyles[status],
    ]}
  >
    {status}
  </span>
  <h3 class="mt-2 font-semibold">{title}</h3>
</article>
```

The object form is the one you'll reach for most:

```astro
<article
  class:list={[
    'rounded-lg border p-4',
    { 'bg-white': !dark, 'bg-neutral-900': dark },
    { 'opacity-70 line-through': status === 'done' },
  ]}
>
```

Any falsy value in the array is skipped, so `status === 'done' && 'opacity-70'` works the same way it would in JavaScript.

### Resolving Tailwind Conflicts With a class Prop

There's a problem hiding here. Suppose a caller wants to override the padding:

```astro
<TaskCard title="Fix the login redirect" class="p-8" />
```

Now the card has both `p-4` (from the component) and `p-8` (from the caller). Which one wins? With plain `class:list`, both class names end up in the output, and the winner is determined by CSS source order in the generated stylesheet — not by the order you wrote them. That's a frustrating bug to chase.

The fix is to let callers pass a `class` prop and merge it with Tailwind-aware conflict resolution:

```bash
npm install clsx tailwind-merge
```

```ts
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

`clsx` handles conditional class composition (arrays, objects, falsy values). `tailwind-merge` understands Tailwind's class groups and resolves conflicts in favor of the last one — so `cn('p-4', 'p-8')` produces `p-8`, not `p-4 p-8`.

Wire it into the component:

```astro
---
import { cn } from '../lib/utils'

interface Props {
  title: string
  class?: string
  // ...the rest of the interface
}

const { title, class: className, ... } = Astro.props
---

<article class={cn('rounded-lg border bg-white p-4', priorityStyles[priority], className)}>
```

Note that `class` is a reserved word in JavaScript, so it has to be destructured as `class: className` and renamed. That's a small annoyance worth knowing about before you hit it.

Switching from `class:list` to `cn` is the right call once you accept a `class` prop, because `cn` already handles the conditional forms that `class:list` does. Keep `class:list` for components that don't accept a `class` prop.

## Adding Slots for Caller-Provided Content

Props are for data the component understands. When a caller needs to supply actual markup — a button, a menu, a chart — that's what slots are for in Astro.

A slot is a placeholder in the component's template that receives whatever the caller passes as children:

```astro
---
// src/components/TaskCard.astro
---

<article class="rounded-lg border bg-white p-4">
  <h3 class="font-semibold">{title}</h3>
  {description && <p class="text-sm text-slate-600">{description}</p>}

  <div class="mt-3">
    <slot />
  </div>
</article>
```

The caller fills it with any markup:

```astro
<TaskCard title="Fix the login redirect">
  <button class="rounded bg-blue-600 px-3 py-1 text-sm text-white">Assign</button>
</TaskCard>
```

Everything the caller passes without a `slot` attribute goes into the default slot.

### Named Slots

When a card has distinct regions — actions at the bottom, metadata in the corner — give each one a name:

```astro
---
// src/components/TaskCard.astro
---

<article class="rounded-lg border bg-white p-4">
  <div class="flex items-start justify-between">
    <h3 class="font-semibold">{title}</h3>
    <slot name="badge" />
  </div>

  {description && <p class="text-sm text-slate-600">{description}</p>}

  <div class="mt-3">
    <slot name="actions" />
  </div>
</article>
```

The caller targets them with the `slot` attribute:

```astro
<TaskCard title="Fix the login redirect">
  <span slot="badge" class="text-xs text-slate-500">#142</span>
  <button slot="actions" class="rounded bg-blue-600 px-3 py-1 text-sm text-white">
    Assign
  </button>
</TaskCard>
```

One important rule: **named slots must be an immediate child of the component.** You can't wrap them in a `<div>` and expect the slot attribute to still be found — the attribute has to be on the element directly inside the component tag.

### Fallback Content and Conditional Rendering

A slot can provide default content that renders when the caller doesn't supply it:

```astro
<div class="mt-3">
  <slot name="actions">
    <span class="text-xs text-slate-400">No actions</span>
  </slot>
</div>
```

There's a subtlety worth knowing: the fallback only appears when *no* matching slot element exists. If the caller passes an empty `<span slot="actions"></span>`, that empty element is still a match, and the fallback will not render.

You can also use `Astro.slots.has()` to conditionally render a wrapper:

```astro
---
const hasActions = Astro.slots.has('actions')
---

{hasActions && (
  <div class="mt-3 flex gap-2">
    <slot name="actions" />
  </div>
)}
```

This is the slot equivalent of making a prop optional — the wrapper only appears when there's something to put in it.

## Deciding Between Props and Slots

Now the question that comes up constantly: given a piece of content, should it be a prop or a slot?

The test is short: **can the component do something with the value other than print it?**

- If yes, it's a **prop**. The component sorts it, caps it, styles it, or makes decisions based on it.
- If no, it's a **slot**. The component places it and doesn't inspect it.

`tags={['auth', 'bug']}` is a prop. The component might render them as chips, show only the first three with a "+2" overflow indicator, and link each to a filtered route. `dueDate` is a prop — the component formats it and computes whether it's overdue. Neither of those works as a slot, because the component needs to *understand* them.

Arbitrary markup a caller wants to place — an action button, a chart, a nested list — is a slot. The component has no business knowing what it is.

Two mistakes to avoid in both directions. A prop typed as `string` when the caller actually wants to pass markup leads to `set:html` and, eventually, an injection bug. And a slot used for structured data throws away the component's ability to do anything intelligent with it.

## Documenting the Contract

A component's props are only discoverable if you say something about them. Astro components don't have a docstring convention, but a comment block at the top of the frontmatter is the natural place:

```astro
---
// src/components/TaskCard.astro
/**
 * A card representing one task.
 *
 * @param title - Required. The task name.
 * @param description - Optional one-line summary.
 * @param status - Optional. One of todo, in-progress, done. Defaults to todo.
 * @param priority - Optional. One of low, medium, high. Defaults to medium.
 * @param href - Optional. Makes the card's title a link.
 */
interface Props {
  // ...
}
```

Two habits make this worth the effort. First, document the *defaults* alongside the type — a consumer reading `status?: 'todo' | 'in-progress' | 'done'` can't tell that omitting it gives `todo`. Second, spell out the allowed values in prose, so the union type isn't the only source of truth for someone reading the file outside an editor.

For a component used by more than one team, a short README in the components directory — or a catalog page that renders every variant side by side — scales better than comments, because it can show the component rather than describe it.

## Common Mistakes

**Passing functions to HTML attributes.** Astro components can't take event handler props the way React components can — the component script is TypeScript that runs at build time, and there's no runtime to hold the function. Use a `<script>` tag for event handling, or hydrate a framework component as an island:

```astro
<article>
  <button id="assign">Assign</button>
</article>

<script>
  document.querySelector('#assign')?.addEventListener('click', () => {
    console.log('clicked')
  })
</script>
```

**Building class strings with `&&` inside template literals.** `class={`p-4 ${cond && 'text-red'}`}` can produce a literal `"p-4 false"` when `cond` is false, because `false` interpolates as the string `"false"`. Use `class:list` or `cn`, which filter falsy values properly.

**Forgetting `as const` on variant lookups.** Covered above — the cost is a runtime `undefined` class name instead of a compile error.

**Adding a boolean to express a new style.** Before adding `isFeatured`, ask whether `featured` could be a new *value* of an existing prop. Booleans don't compose; unions do.

**Accepting a `class` prop without `tailwind-merge`.** You hand the caller an override that silently loses half the time. If you offer the escape hatch, make it reliable.

**Assuming props are reactive.** Astro components render once. A value computed in the frontmatter is final for that render. If you need interactivity, that means a client-side script or a hydrated framework component.

## What You've Learned

Astro's component model is deliberately small: props in, HTML out, no client-side runtime by default. That simplicity is what makes the design decisions visible, because everything depends on how you structure the contract rather than on how the framework handles re-rendering.

The transferable lessons:

- **Declare the props interface before writing any markup.** It's free, and it turns "what does this component accept?" from a question you answer later into one you answer once.
- **Prefer union types to booleans.** One prop with three values beats three booleans with eight combinations.
- **Use one prop per independent visual axis.** Combining orthogonal dimensions multiplies your variants and makes some combinations inexpressible.
- **Keep the set of valid states closed.** Required fields, literal unions, and `as const` lookups turn runtime surprises into compile errors.
- **Props for data, slots for markup.** The "can the component do something with it besides print it?" test answers it in one line.
- **Make the escape hatch reliable.** If you accept a `class` prop, merge it with `tailwind-merge` so overrides actually work.

Those principles apply well beyond Astro. Any component in any framework is a contract, and the components that survive contact with real requirements are the ones whose contracts were designed rather than accumulated.
