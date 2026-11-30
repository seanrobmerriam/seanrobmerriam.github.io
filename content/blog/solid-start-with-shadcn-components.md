---
title: "Building a Solid Start App With shadcn/ui Components"
description: "Install solidcn in a SolidStart app, then use its components to build a task list with server reads and form submissions."
date: 2026-09-15
minRead: 6
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

A task board is a good way to see where SolidStart and a component registry meet. The registry gives you a card, button, and input. SolidStart loads the tasks and handles the form. You can change the card’s appearance without touching how the list is fetched.

## Set up SolidStart and solidcn

Run `npm create solid@latest`, choose the SolidStart 2 basic template, and open the generated project. This example uses the Solid Router template. SolidStart 2 requires Node.js 24 or newer and uses Vite 8. Keep the template’s deployment plugin in `vite.config.ts`. [SolidStart 2 setup](https://docs.solidjs.com/solid-start/v2/getting-started)

Install the Tailwind 4 Vite plugin and add `tailwindcss()` to the existing `plugins` array in `vite.config.ts`, importing it from `@tailwindcss/vite`. Put `@import "tailwindcss";` at the top of the stylesheet imported by `src/app.tsx`.

```sh
npm install tailwindcss @tailwindcss/vite
npx solidcn@latest init
npx solidcn@latest add button card input dialog
```

`solidcn` is a community port of shadcn/ui for Solid. Its CLI adds component source to your project and sets up the theme tokens and import alias. Check the generated paths after the command runs. The example below assumes the default `~/components/ui/` imports. [solidcn setup](https://github.com/solidcn-ui/solidcn)

When editing generated components, read changing props through `props.name` or `splitProps`. The returned objects preserve reactive property access. Reading a prop into a local variable during component setup captures its current value, so a later parent update won’t reach that variable. A dialog can use the registry’s trigger, content, and title components so the primitive handles focus and keyboard behavior. Keep a visible title even if you restyle the dialog.

## Load the list and add a task

The queries below use a shared in-memory array for local experimentation. It resets on server restart, may differ between server instances, and is shared by everyone using that process. A real task board needs persistent storage and per-user authorization.

```ts
// src/lib/tasks.ts
import { action, query } from '@solidjs/router'

type Task = { id: string; title: string }

const tasks: Task[] = [{ id: 'first', title: 'Update the onboarding guide' }]

export const getTasks = query(async () => {
  'use server'
  return [...tasks]
}, 'tasks')

export const addTask = action(async (data: FormData) => {
  'use server'
  const rawTitle = data.get('title')
  if (typeof rawTitle !== 'string') throw new Error('Enter a task title.')

  const title = rawTitle.trim()
  if (!title || title.length > 120) {
    throw new Error('Enter a title between 1 and 120 characters.')
  }

  tasks.unshift({ id: crypto.randomUUID(), title })
}, 'add-task')
```

`query` gives the read a cache key. The route’s `preload` starts that read early, and the component consumes it through `createAsync`. Keep the query call inside the accessor so it can track reactive inputs if you add a filter later. [Solid Router queries](https://docs.solidjs.com/solid-router/data-fetching/queries)

```tsx
// src/routes/index.tsx
import { createAsync } from '@solidjs/router'
import { ErrorBoundary, For, Suspense } from 'solid-js'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { Input } from '~/components/ui/input'
import { addTask, getTasks } from '~/lib/tasks'

export const route = {
  preload: () => getTasks(),
}

export default function TaskBoard() {
  return (
    <main class="mx-auto max-w-xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>Tasks</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <form action={addTask} method="post" enctype="multipart/form-data">
            <label for="task-title">Task title</label>
            <Input id="task-title" name="title" required maxlength={120} />
            <Button type="submit">Add task</Button>
          </form>
          <ErrorBoundary fallback={<p role="alert">Could not load tasks.</p>}>
            <Suspense fallback={<p>Loading tasks…</p>}>
              <TaskList />
            </Suspense>
          </ErrorBoundary>
        </CardContent>
      </Card>
    </main>
  )
}

function TaskList() {
  const tasks = createAsync(() => getTasks())

  return (
    <ul class="space-y-2">
      <For each={tasks()}>{(task) => <li>{task.title}</li>}</For>
    </ul>
  )
}
```

The form posts to a server action, which gives it a native submission path without a client click handler. The explicit multipart encoding matches the `FormData` the handler expects on a native submission. The browser’s `required` and `maxlength` checks give immediate feedback, and the handler validates the value again on the server. [SolidStart data mutations](https://docs.solidjs.com/solid-start/v2/building-your-application/data-mutation) · [Solid Router action reference](https://docs.solidjs.com/solid-router/reference/data-apis/action)

After a successful submission, the router can revalidate active queries and show the updated list. If the page later loads several unrelated resources, use a router response helper to target the tasks query by key. The card and button can stay exactly where they are while you change the storage or refresh behavior behind the form. [Solid Router revalidation](https://docs.solidjs.com/solid-router/data-fetching/revalidation)
