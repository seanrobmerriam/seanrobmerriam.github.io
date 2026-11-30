---
title: "Server Functions in TanStack Start: A Practical Guide"
description: "Build a TanStack Start task view and see where validation, HTTP methods, and authorization fit."
date: 2026-04-21
minRead: 6
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

A task page needs a list when it opens and a way to submit changes after it loads. In TanStack Start, both can go through server functions. The calls look like ordinary async functions in React, but when they run in the browser, Start sends an HTTP request. That distinction explains most of the decisions in this example.

## Read tasks in a route loader

Create a React Start app with `npx @tanstack/cli@latest create task-board --framework React --blank`. Follow the prompts, then install Zod with `npm install zod` inside the project. [TanStack Start setup](https://tanstack.com/start/latest/docs/framework/react/getting-started)

Start with sample data. This is enough to see the call flow before introducing a database.

```ts
// src/features/tasks.functions.ts
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const listTasks = createServerFn({ method: 'GET' }).handler(async () => [
  { id: 'onboarding', title: 'Update the onboarding guide' },
])

const taskInput = z.object({ title: z.string().trim().min(1).max(120) })

export const draftTask = createServerFn({ method: 'POST' })
  .validator(taskInput)
  .handler(async ({ data }) => ({
    id: crypto.randomUUID(),
    title: data.title,
  }))
```

The validator trims the title and checks its length on the server. TypeScript helps your own callers pass the right shape, while the schema checks what actually arrives. The handler receives the parsed value in `data`. [Server function parameters and validation](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions#parameters--validation)

```tsx
// src/routes/index.tsx
import { createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { draftTask, listTasks } from '../features/tasks.functions'

export const Route = createFileRoute('/')({
  loader: () => listTasks(),
  component: TaskBoard,
})

function TaskBoard() {
  const tasks = Route.useLoaderData()
  const createDraft = useServerFn(draftTask)
  const [draft, setDraft] = useState<{ id: string; title: string }>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = new FormData(event.currentTarget).get('title')
    if (typeof title !== 'string') return

    setError('')
    setDraft(undefined)
    setPending(true)
    try {
      setDraft(await createDraft({ data: { title } }))
    } catch {
      setError('Could not create the draft. Check the title and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <ul>
        {tasks.map((task) => <li key={task.id}>{task.title}</li>)}
      </ul>
      <form onSubmit={submit}>
        <label>
          Task title
          <input name="title" required maxLength={120} />
        </label>
        <button disabled={pending}>Preview draft</button>
      </form>
      {draft && <p role="status">Draft: {draft.title}</p>}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
```

During server rendering, the loader can call `listTasks` in process. During client navigation, a loader can also run in the browser, where Start calls the server function over HTTP. The form uses a React event handler and needs JavaScript. A `POST` server function can accept `FormData` directly, but accepting that payload alone does not make a form work without JavaScript.

## Decide what crosses the wire

Use `GET` for reads and `POST` for mutations. The browser sends `GET` input in the URL, so keep it small and leave sensitive data out of it. Pick response fields deliberately too. Here the list and draft return only plain objects with strings, which can travel across the wire and be rendered directly.

Use a server-only module for database clients and private configuration. You can statically import its helper into a server-function file and call that helper from the handler. The client build receives a stub for the server function. Keep secrets out of the data you return, and use `createServerOnlyFn` for a local helper that should fail if invoked in the browser. [TanStack Start execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model)

## Add authorization before persisting tasks

The preview above only creates a draft in React state. When you replace it with a database insert, identify the caller on the server and scope the insert to that user. A route’s `beforeLoad` hook can redirect a signed-out visitor away from the page, but the server function needs its own authorization check. For example, adapt this middleware to your application’s session helper.

```ts
import { redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { findUserFromSession } from './session.server'

export const requireUser = createMiddleware({ type: 'function' })
  .server(async ({ next }) => {
    const user = await findUserFromSession(getRequest())
    if (!user) throw redirect({ to: '/login' })
    return next({ context: { userId: user.id } })
  })
```

Attach it with `.middleware([requireUser])` and use `context.userId` when reading or writing records. If a request includes a task ID, check that the task belongs to the caller as part of the database operation. That keeps the same rules in force whether someone reaches the function from the task page or from another entry point. [TanStack Start middleware](https://tanstack.com/start/latest/docs/framework/react/guide/middleware)
