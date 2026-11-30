---
title: "Building a Solid Start App With shadcn/ui Components"
description: "A full walkthrough of SolidStart with shadcn-style components: scaffolding the app, installing a Solid port of shadcn, understanding splitProps and cva, then wiring up data loading and mutations."
date: 2026-09-15
minRead: 12
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

## What You'll Build

SolidStart gives you a full-stack Solid application: file-based routing, server rendering, server functions, and a build pipeline that produces a standard Vite server output. On top of that, the shadcn/ui component model gives you accessible, unstyled-by-default components that you own and can restyle freely.

The complication worth addressing up front: **there is no official shadcn/ui for Solid.** The React version of shadcn/ui is the reference implementation, and the Solid ecosystem has community ports of it. This tutorial uses `solidcn`, which is the most actively maintained of the ports, and explains the choices involved so you can make an informed pick.

By the end you'll have a working SolidStart application with:

- A Tailwind v4 design-token setup
- shadcn-style components installed locally and owned by your project
- Data loading through `query` and `createAsync`
- Mutations through `action`, with a form that works without JavaScript
- An understanding of Solid's fine-grained reactivity and how it changes component code

The example is a task list with add and complete actions.

## Creating a SolidStart Project

Start with the official Solid scaffolder:

```bash
npm init solid@latest
```

The CLI asks a short series of questions:

```
◆ Project Name
  task-board
◆ Is this a SolidStart project?
  ● Yes / ○ No
◆ Template
  ● basic / ○ with-tailwindcss
◆ Use TypeScript
  ● Yes / ○ No
```

To skip the prompts entirely:

```bash
npm init solid -- task-board basic --solidstart --ts --v2
```

The `--v2` flag selects SolidStart 2, which requires **Node.js 24 or newer** and **Vite 8**. SolidStart 2 replaced the older Vinxi build layer with Vite's Environment API directly, which means Tailwind CSS v4 works properly and deployment targets don't need a framework-specific adapter.

Install dependencies and start the dev server:

```bash
cd task-board
npm install
npm run dev
```

### The SolidStart 2 Project Structure

```
src/
├── app.tsx           # Root component, router setup
├── routes/
│   └── index.tsx     # Home page → /
├── components/
│   └── ui/           # shadcn components land here
├── lib/
│   └── utils.ts      # The cn() helper
├── entry-client.tsx
└── entry-server.tsx
```

Framework configuration lives in `vite.config.ts` rather than a separate config file:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { solidStart } from '@solidjs/start/config'
import { nitro } from 'nitro/vite'

export default defineConfig({
  plugins: [solidStart(), nitro()],
})
```

And the root component wires up file-based routing:

```tsx
// src/app.tsx
import { Router } from '@solidjs/router'
import { FileRoutes } from '@solidjs/start/router'
import { Suspense } from 'solid-js'

export default function App() {
  return (
    <Router
      root={(props) => (
        <Suspense>{props.children}</Suspense>
      )}
    >
      <FileRoutes />
    </Router>
  )
}
```

Every file in `src/routes/` becomes a route. `index.tsx` is `/`, `about.tsx` is `/about`, `[id].tsx` is a dynamic segment, and `blog/[slug].tsx` nests under `/blog`.

## Setting Up Tailwind CSS v4

Tailwind v4 is configured through its Vite plugin rather than a `tailwind.config.js` file:

```bash
npm install tailwindcss @tailwindcss/vite
```

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { solidStart } from '@solidjs/start/config'
import { nitro } from 'nitro/vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss(), solidStart(), nitro()],
})
```

```css
/* src/app.css */
@import "tailwindcss";
```

Then import that stylesheet from your root component so it's included on every page:

```tsx
import './app.css'
```

Tailwind v4 uses CSS-first configuration — theme values are declared as CSS custom properties in the stylesheet rather than in a JavaScript config file:

```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(0.55 0.16 255);
  --color-primary-foreground: oklch(0.99 0 0);
  --radius-card: 0.75rem;
}
```

Utility classes pick these up automatically: `bg-primary`, `text-primary-foreground`.

## Installing shadcn/ui Components for Solid

Now the port question. The Solid ecosystem has three main community ports of shadcn/ui, and they differ in registry breadth, CLI maturity, and which underlying primitives they use.

`solidcn` is the most complete and the one this tutorial uses. It ships 42+ components under `@solidcn/core`, built on Kobalte (accessible headless primitives) and corvu (unstyled primitives), with Tailwind v4 and `class-variance-authority`.

Initialize it in your project:

```bash
npx solidcn@latest init
```

The init command performs setup: it writes a `solidcn.json` configuration file, adds the theme tokens to your CSS entry point, checks that the `@tailwindcss/vite` plugin is registered, sets up the `~/*` import alias, and installs the shared packages.

Then add components:

```bash
npx solidcn@latest add button card input label dialog dropdown-menu
```

Each component is copied into `src/components/ui/` as source code you own. That's the whole premise of shadcn/ui: you get the code, not a dependency on someone else's rendering decisions.

### What the Other Ports Look Like

For context, since you'll encounter them:

- **`shadcn-solidjs`** is a deliberately faithful port of shadcn's own CLI, kept wire-compatible with it, and carries a broader set: Kobalte, corvu *and* Ark UI, plus TanStack Table, Embla Carousel, Modular Forms, and Chart.js.
- **`shadcn-solid`** is the oldest of the three, community-led and built on Kobalte. It works, but it's the one I'd be most cautious about starting a new project on.

What all three have in common matters more than their differences: they build on the same primitive layer. Kobalte handles focus management, keyboard navigation, and ARIA correctly, and since you're copying the component source anyway, the choice of port affects your registry and CLI more than your component APIs. **Pick one and stay in it** — a `Dialog` from one port and a `Dialog` from another are different files with different internals, and mixing them gets you two subtly different implementations of the same widget.

## Understanding the Component Anatomy

Before building anything, it's worth understanding what an installed component looks like, because Solid's reactivity model shows up in it.

Here's a representative shadcn-style button:

```tsx
// src/components/ui/button.tsx
import { splitProps, type ComponentProps } from 'solid-js'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '~/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        outline: 'border border-input bg-background hover:bg-accent',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4',
        lg: 'h-11 px-6',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    class?: string
  }

export function Button(props: ButtonProps) {
  const [local, rest] = splitProps(props, ['variant', 'size', 'class', 'children'])

  return (
    <button
      class={cn(buttonVariants({ variant: local.variant, size: local.size }), local.class)}
      {...rest}
    >
      {local.children}
    </button>
  )
}
```

Four things in that file are worth understanding.

**`cva` is a variant utility.** It takes a base class string and a set of variant maps, and produces a function that assembles the right classes for a given combination. `defaultVariants` supplies fallbacks. This is the same "closed set of legal values" idea as a hand-written lookup table, expressed declaratively — a `variant` prop with three values rather than three booleans.

**`splitProps` is not optional.** Solid props are getters, which is what makes updates fine-grained. Destructuring a prop reads its value *once* and discards the reactive link:

```tsx
// This silently stops updating in Solid
const { variant, children } = props
```

`splitProps` solves this by taking the props you want to use locally and returning the rest to spread onto the element:

```tsx
const [local, rest] = splitProps(props, ['variant', 'size', 'class', 'children'])
```

`local.variant` stays reactive; `rest` contains the native button attributes and spreads onto the element. If you see a Solid component that destructures props directly, it's a bug — and `splitProps` appearing throughout a component library is a good sign that the author understood the model.

**`cn` merges Tailwind classes.** It's a small helper combining `clsx` (conditional class composition) and `tailwind-merge` (conflict resolution):

```ts
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

This matters because `class` is an escape hatch. Without `tailwind-merge`, a caller's `class="h-12"` and the component's `h-10` would both end up in the output, and which one wins depends on CSS source order rather than intent.

**`ComponentProps<'button'>` extends the native props.** The button accepts every native button attribute — `type`, `disabled`, `onClick` — with full typing.

## Building the Interface

With components installed, building a page is ordinary Solid work:

```tsx
// src/routes/index.tsx
import { For, Show } from 'solid-js'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'

export default function Home() {
  const tasks = [
    { id: '1', title: 'Fix the login redirect', done: false },
    { id: '2', title: 'Write the migration guide', done: true },
  ]

  return (
    <main class="mx-auto max-w-2xl p-8">
      <h1 class="mb-6 text-2xl font-semibold">Tasks</h1>

      <div class="flex flex-col gap-3">
        <For each={tasks}>
          {(task) => (
            <Card>
              <CardHeader>
                <CardTitle>{task.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <Show when={!task.done}>
                  <Button variant="outline" size="sm">Mark complete</Button>
                </Show>
              </CardContent>
            </Card>
          )}
        </For>
      </div>
    </main>
  )
}
```

Two Solid idioms are visible here. `<For>` is the list renderer — it's keyed by reference and is more efficient than a `.map()` when the list changes, because it reuses existing DOM nodes instead of recreating them. `<Show>` renders its children conditionally when the `when` prop is truthy, and has a `fallback` prop for the other case.

## Adding a Dialog Component

Modal dialogs are where the difference between a real UI library and a hand-rolled one shows, because focus management, keyboard handling, and ARIA attributes are all subtle and easy to get wrong.

The shadcn Dialog wraps Kobalte's `Dialog` primitive, which handles the hard parts:

```tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '~/components/ui/dialog'
import { Button } from '~/components/ui/button'

function EditTaskDialog({ taskId }: { taskId: string }) {
  return (
    <Dialog>
      <DialogTrigger as={Button} variant="outline">
        Edit
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
        </DialogHeader>

        <form method="post" action={updateTask}>
          <input type="hidden" name="id" value={taskId} />
          <Input name="title" placeholder="Task title" />
          <Button type="submit">Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

Three details worth noticing.

**`DialogTrigger as={Button}`** composes two components. The trigger is a button, but it's the dialog primitive's trigger — it manages the open state and the ARIA wiring. The `as` prop tells the primitive which element to render as.

**The form inside the dialog posts directly.** Because the action is attached to the form's `action` attribute, the dialog works with JavaScript disabled and progressively enhances when JavaScript is available. The dialog closes as a consequence of the submission, not because you wrote code to close it.

**Kobalte handles focus.** When the dialog opens, focus moves into it; when it closes, focus returns to the trigger. That behavior is the reason to use a primitive here rather than a `<div>` with `position: fixed`.

## Loading Data With query and createAsync

SolidStart gets its data primitives from `@solidjs/router`. The pattern is a `query` — a server function with a cache key — read through `createAsync`.

```ts
// src/server/tasks.ts
import { query } from '@solidjs/router'
import { db } from '~/server/db'

export const getTasks = query(async () => {
  'use server'
  return db.tasks.findMany({ orderBy: { createdAt: 'desc' } })
}, 'tasks')
```

The `'use server'` directive marks the function as server-only. It's stripped from the client bundle and the function becomes an RPC call. The second argument to `query` is the cache key.

Read it in a component:

```tsx
import { createAsync, query } from '@solidjs/router'
import { For, Suspense } from 'solid-js'

const getTasks = query(async () => {
  'use server'
  return db.tasks.findMany()
}, 'tasks')

export default function Home() {
  const tasks = createAsync(() => getTasks())

  return (
    <Suspense fallback={<p>Loading…</p>}>
      <For each={tasks()}>
        {(task) => <li>{task.title}</li>}
      </For>
    </Suspense>
  )
}
```

`createAsync` returns an accessor, not a value — you call `tasks()` to read the current result. Because the underlying data is asynchronous, the component must be wrapped in `<Suspense>` with a fallback, or Solid will warn about reading from an unresolved resource.

You can also prefetch data so it's ready before the route renders:

```ts
export const route = {
  preload: () => getTasks(),
}
```

The second argument to `query` is the cache key. It's worth understanding what that key is doing, because it's the mechanism you use to invalidate cached data after a mutation — a `query` exposes its key, and a mutation can ask the router to refresh exactly that query. The next section covers that in full.

If you're coming from the 0.x era of SolidStart, note that `createServerData$` and `createServerAction$` are deprecated. The current API is `query` and `action` from `@solidjs/router`.

## Mutations With action

Writes go through `action`, which mirrors `query` but is for state changes:

```ts
// src/server/tasks.ts
import { action } from '@solidjs/router'
import { db } from '~/server/db'

export const addTask = action(async (formData: FormData) => {
  'use server'
  const title = String(formData.get('title') ?? '').trim()

  if (!title) {
    throw new Error('Title is required')
  }

  return db.tasks.create({ title })
}, 'addTask')
```

For a form, pass the action straight to the `action` attribute:

```tsx
import { useSubmission } from '@solidjs/router'

function AddTaskForm() {
  const submission = useSubmission(addTask)

  return (
    <form action={addTask} method="post" class="flex gap-2">
      <Input name="title" placeholder="What needs doing?" />
      <Button type="submit" disabled={submission.pending}>
        {submission.pending ? 'Adding…' : 'Add'}
      </Button>
    </form>
  )
}
```

Because the action is attached to a real `<form>` with `method="post"`, the form works before JavaScript loads — the browser posts it and the server handles it. That's progressive enhancement, and it's why SolidStart's action API is designed around `FormData`.

`useSubmission` gives you the pending state and the submitted input, so you can disable the button or preserve what the user typed.

For programmatic calls — a button in a toolbar, a keyboard shortcut — use `useAction`:

```tsx
import { useAction } from '@solidjs/router'

function CompleteButton({ id }: { id: string }) {
  const complete = useAction(completeTask)

  return <Button size="sm" onClick={() => complete(id)}>Complete</Button>
}
```

After a mutation, invalidate the affected queries so the list refreshes:

```ts
import { revalidate } from '@solidjs/router'

const completeTask = action(async (id: string) => {
  'use server'
  await db.tasks.update({ where: { id }, data: { done: true } })
  return revalidate(getTasks.key)
}, 'completeTask')
```

## Common Mistakes

**Destructuring props in a Solid component.** `const { variant } = props` breaks reactivity. Use `splitProps`. This is the mistake React developers make most often, and it fails silently — the component renders correctly once, then stops updating.

**Forgetting `<Suspense>` around `createAsync`.** Reading an unresolved async resource without a Suspense boundary produces a warning and an empty render.

**Using `createServerData$` or `createServerAction$`.** Those are 0.x APIs. Use `query` and `action`.

**Forgetting `'use server'`.** Without the directive, the function body is bundled for the client and your database credentials go with it.

**Mixing ports.** A `Dialog` from `solidcn` and a `Dialog` from `shadcn-solidjs` are different implementations. Pick one port.

**Passing `class` without `tailwind-merge`.** Your overrides lose about half the time, depending on stylesheet order rather than intent.

**Assuming props update like React.** Solid's reactivity is fine-grained and compile-time-optimized. Components re-render far less, but the rules for reading reactive values are different, and `splitProps` is the idiom that keeps them straight.

**Ignoring the Node 24 requirement.** SolidStart 2 needs Node 24+ and Vite 8. On older Node versions the install itself may fail in confusing ways.

**Expecting the 1.x config file.** SolidStart 1 used `app.config.ts` and Vinxi. SolidStart 2 puts configuration in `vite.config.ts` and uses Vite's Environment API. If you're following a v1 tutorial, that mismatch will cost you an hour.

## What You've Learned

SolidStart is a full-stack Solid framework built directly on Vite 8, with file-based routing, server functions, and a data layer built around `query`/`action` and `createAsync`/`useAction`.

The shadcn model transfers to Solid cleanly because it's a workflow, not a dependency — copy the source, own it, restyle it. The primitives underneath (Kobalte, corvu) handle accessibility, and `class-variance-authority` gives you a closed set of variants rather than a pile of booleans.

The things that will take you the longest to get right:

- **`splitProps` is the idiom, not an optimization.** Solid's fine-grained reactivity makes naive destructuring a silent bug.
- **Actions work without JavaScript.** Attaching an action to a form's `action` attribute gives you progressive enhancement for free, which is a design constraint worth leaning into rather than working around.
- **The server directive is load-bearing.** `'use server'` is what keeps your database code out of the browser bundle.
- **Pick one port and stay in it.** The differences between Solid's shadcn ports are smaller than the differences between mixing them.

And one piece of context that doesn't change any of the above: SolidStart 2.0 was released in August 2026, and shortly after, its capabilities began folding down into Solid core, a start mode, and a router-neutral package. The APIs in this tutorial are current, and the direction is toward more granular packages rather than less. If you're starting something new, Solid core plus the primitives are the most durable layer to build on.
