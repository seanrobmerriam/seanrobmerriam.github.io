---
title: "Server Functions in TanStack Start: A Practical Guide"
description: "Build a full-stack TanStack Start app around createServerFn: validating input, calling server code from loaders and components, choosing methods, adding middleware, and avoiding the auth trap."
date: 2026-04-21
minRead: 12
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

## What You'll Build

TanStack Start gives you one primitive that changes how you structure a full-stack app: the **server function**. You write a function, the framework keeps it on the server, and you call it from anywhere — a route loader, a component, an event handler, another server function — with the same syntax in every case.

That's a compelling pitch, and it's easy to take it at face value. The more useful way to think about a server function is as an **RPC endpoint that happens to look like a function**. Once you internalize that, the API stops being surprising and starts being useful, because the rules that apply to any network boundary apply here: inputs need validating, payloads need to be serializable, and authorization has to happen where the request lands.

This tutorial builds a task-tracking application around that idea. You'll create a project, write and validate server functions, call them from both the server (loaders) and the client (event handlers), add shared authentication middleware, and learn the specific mistakes that this abstraction makes easy to make.

## Creating the Project

TanStack Start is built on TanStack Router, and the fastest way in is the official CLI:

```bash
npx @tanstack/cli@latest create
```

The CLI walks through the project name, package manager, and optional add-ons like Tailwind CSS and ESLint. To skip the prompts and accept the defaults (a Start app with file-based routing and SSR):

```bash
npx @tanstack/cli@latest create task-app -y
```

Then install and run:

```bash
cd task-app
npm install
npm run dev
```

The app now runs on `http://localhost:3000`. The project layout follows the file-based router convention:

```
src/
├── routes/
│   ├── __root.tsx        # Root layout
│   └── index.tsx         # Home route → /
├── server/               # Your server functions live here
├── components/
└── router.tsx            # Router configuration
```

Two conventions worth adopting from the start. Put server functions in `src/server/` so it's obvious at a glance which code runs only on the server. And keep them in files that aren't imported by client components for their side effects — importing the *function* from a component is fine and expected, because the build replaces the implementation with an RPC stub in the client bundle.

## Your First Server Function

A server function has three parts: a method, an optional validator, and a handler.

```ts
// src/server/tasks.ts
import { createServerFn } from '@tanstack/react-start'

export const listTasks = createServerFn().handler(async () => {
  return [
    { id: '1', title: 'Fix the login redirect', done: false },
    { id: '2', title: 'Write the migration guide', done: true },
  ]
})
```

Call it the way you'd call any async function:

```ts
const tasks = await listTasks()
```

There's no `.data` wrapper on this one because it takes no input. Functions with input take the validated value as the first argument — you'll see that in the next section.

The important thing to understand is what the build does with this. When `src/server/tasks.ts` is imported by a component, the client bundle receives a **stub** that makes an HTTP request, not the handler body. The code inside `.handler()` never reaches the browser. That's why it's safe to read a database connection string or call a private API inside it.

You can verify this yourself: open your app's network tab, trigger the function from the browser, and you'll see the RPC request go out. Then check the served JavaScript bundle for your handler body — it won't be there.

## Validating the Input

Any server function that accepts input needs a validator. The input arrives from the client, which means it is untrusted no matter what the TypeScript types say.

```ts
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const getTask = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    return { id: data.id, title: 'Fix the login redirect', done: false }
  })
```

The `.validator()` call runs on the server, after the value has already crossed the wire. Its job is to reject malformed input and to give the handler a value with a guaranteed shape.

Zod is the common choice, and TanStack Start ships an adapter for it:

```ts
import { zodValidator } from '@tanstack/zod-adapter'

export const getTask = createServerFn({ method: 'GET' })
  .validator(zodValidator(z.object({ id: z.string().min(1) })))
  .handler(async ({ data }) => {
    return { id: data.id }
  })
```

Either form works. The plain function form is shorter; the adapter form integrates with the framework's validation types more cleanly when you have a schema shared across several functions.

You can also write a validator by hand when a schema library is overkill:

```ts
export const getTask = createServerFn({ method: 'GET' })
  .validator((data: { id: string }) => {
    if (typeof data?.id !== 'string' || data.id.length === 0) {
      throw new Error('id must be a non-empty string')
    }
    return data
  })
  .handler(async ({ data }) => {
    return { id: data.id }
  })
```

Note that `.handler()` receives an object with a `data` property rather than the value directly. That's deliberate — it gives the framework room to pass along the request context, the middleware context, and anything else it wants to make available, without changing your function signature every time.

## Calling a Server Function From a Loader

Route loaders are where server functions earn their keep. A loader runs on the server before the page renders, so it can call a server function without any network round trip.

```tsx
// src/routes/index.tsx
import { createFileRoute } from '@tanstack/react-router'
import { listTasks } from '~/server/tasks'

export const Route = createFileRoute('/')({
  loader: () => listTasks(),
  component: TaskList,
})

function TaskList() {
  const { tasks } = Route.useLoaderData()

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>{task.title}</li>
      ))}
    </ul>
  )
}
```

`Route.useLoaderData()` is fully typed from the loader's return value. Change what `listTasks` returns and the component's types change with it.

The pattern generalizes: **a loader is for reading, a server function is for the work**. The distinction matters when the same operation is needed in two places — a loader on one route and an event handler on another. Put the work in the server function and call it from both.

## Calling a Server Function From a Component

Calling from a component is where the RPC boundary becomes visible, because now the call originates in the browser.

```tsx
// src/routes/index.tsx
import { useServerFn } from '@tanstack/react-start'
import { toggleTask } from '~/server/tasks'

function ToggleButton({ taskId }: { taskId: string }) {
  const toggle = useServerFn(toggleTask)

  return (
    <button onClick={() => toggle({ data: { id: taskId } })}>
      Toggle
    </button>
  )
}
```

Two things to notice.

First, the `useServerFn` hook exists so the call gets the framework's client-side plumbing — request handling, validation, and error propagation. You could call `toggleTask({ data: { id } })` directly, but the hook is the supported path and it's what you want in components.

Second, the argument shape is `{ data: ... }`, not the bare value. The `data` wrapper matches what the handler receives, which keeps the two sides symmetric.

For progressive enhancement — a form that works before JavaScript loads — the same function works with `FormData`:

```ts
export const createTask = createServerFn({ method: 'POST' })
  .validator((data: FormData) => {
    const title = data.get('title')
    if (typeof title !== 'string' || !title.trim()) {
      throw new Error('Title is required')
    }
    return { title: title.trim() }
  })
  .handler(async ({ data }) => {
    return { id: crypto.randomUUID(), title: data.title, done: false }
  })
```

`FormData` is permitted for `POST` server functions and is validated on the server before the handler runs, so a hand-rolled validator like the one above is a good habit even when the input looks harmless.

## Choosing GET or POST

`method` defaults to `GET`, and the choice has a concrete consequence: **a `GET` server function carries its input in the query string.**

```ts
export const getTask = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => { /* ... */ })
```

Calling it from the browser produces a request like `/__serverFn?id=123`. That's fine for an identifier. It's a problem for anything you'd rather not have sitting in a proxy log, a browser history entry, or a `Referer` header.

The rule of thumb: `GET` for reads with small, non-sensitive identifiers. `POST` for anything else — mutations, payloads with personal data, tokens, or values above a few dozen characters.

```ts
export const updateTask = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string(), title: z.string().min(1) }))
  .handler(async ({ data }) => {
    return { ...data, done: false }
  })
```

Note the naming convention that makes this obvious at a glance: `get*` functions are `GET`, everything that changes state is `POST`.

## Server-Only Utilities

Not everything you want to keep off the client is worth exposing as an RPC endpoint. Database clients, API clients, configuration loaders, and crypto helpers are all better as plain modules — but you need them to *fail loudly* if they somehow end up in a client bundle.

`createServerOnlyFn` is exactly that:

```ts
// src/server/db.ts
import { createServerOnlyFn } from '@tanstack/react-start'

export const getDb = createServerOnlyFn(async () => {
  return { connectionString: process.env.DATABASE_URL }
})
```

Unlike `createServerFn`, this isn't callable over the network. It's a normal function that throws if it ever executes in the browser. That converts "we'll just remember not to import this in client code" into an actual error message at runtime, which is a much better failure mode.

A useful pattern is to build a module of server-only helpers this way, so anything that touches a secret is guarded by construction rather than by convention.

## Middleware for Shared Policy

Here's the mistake that catches most people, and it's worth understanding before you write a line of auth code.

**A route's `beforeLoad` does not protect a server function.** `beforeLoad` guards the route — the navigation, the loader, and the component tree. But a server function is its own endpoint. Anyone who knows the URL the framework generated can call it directly, regardless of what your route guard says.

The fix is to put the check where the request actually lands: inside the handler, or in middleware the handler opts into.

```ts
// src/server/middleware.ts
import { createMiddleware } from '@tanstack/react-start'

export const requireUser = createMiddleware({ type: 'function' })
  .server(async ({ next }) => {
    const token = getCookie('session')
    const user = await findUserByToken(token)

    if (!user) {
      throw new Error('Unauthorized')
    }

    return next({ context: { userId: user.id } })
  })
```

Attach it to the functions that need it:

```ts
export const listTasks = createServerFn()
  .middleware([requireUser])
  .handler(async ({ context }) => {
    return db.tasks.findMany({ where: { ownerId: context.userId } })
  })
```

The handler now receives `context.userId`, and every function that uses `requireUser` gets the check for free. That's the reason middleware beats an inline check in the handler: the check lives in one place that every protected call passes through, instead of being copied into each handler where one of them will eventually be forgotten.

Middleware can also transform data on the way in, using `.validator()`, and it can run on the client with `.client()`:

```ts
export const withRequestId = createMiddleware({ type: 'function' })
  .client(async ({ next }) => {
    return next({ context: { requestId: crypto.randomUUID() } })
  })
  .server(async ({ next, context }) => {
    console.log(`[${context.requestId}] server function called`)
    return next()
  })
```

Global middleware — applied to every request rather than opted into per function — is registered with `registerGlobalMiddleware` from `@tanstack/react-router`. Use it for cross-cutting concerns like request logging and tracing; use function middleware for authorization.

## Reading Environment Variables

Environment variables in a server function are read **inside the handler**:

```ts
export const callExternalApi = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const apiKey = process.env.EXTERNAL_API_SECRET

    if (!apiKey) {
      throw new Error('EXTERNAL_API_SECRET is not configured')
    }

    const response = await fetch(`https://api.example.com/items/${data.id}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })

    return response.json()
  })
```

This is the single most reassuring property of the whole system. The secret never appears in the client bundle, and there's no risk of accidentally importing an API key into a component that gets shipped to the browser.

It does mean you can't hoist configuration to a module-level constant:

```ts
// Don't do this — the value is captured at module load, which may happen
// in a context where process.env isn't what you expect.
const apiKey = process.env.EXTERNAL_API_SECRET
```

Read it inside the handler, or wrap it in a `createServerOnlyFn` helper that reads it on demand.

## Error Handling

Errors thrown inside a handler propagate to the caller as rejected promises. Handle them where you can act on them:

```ts
export const getTask = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const task = await db.tasks.findUnique({ where: { id: data.id } })

    if (!task) {
      throw new Error(`Task ${data.id} not found`)
    }

    return task
  })
```

For redirects, `redirect` from `@tanstack/react-router` works inside a handler and sends the client to the new location:

```ts
import { redirect } from '@tanstack/react-router'

export const requireUser = createMiddleware({ type: 'function' })
  .server(async ({ next }) => {
    const user = await getCurrentUser()

    if (!user) {
      throw redirect('/login')
    }

    return next({ context: { userId: user.id } })
  })
```

To react to a failure in a component, catch it at the call site:

```tsx
function DeleteButton({ taskId }: { taskId: string }) {
  const remove = useServerFn(deleteTask)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    try {
      await remove({ data: { id: taskId } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <>
      <button onClick={handleClick}>Delete</button>
      {error && <p role="alert" class="text-sm text-red-600">{error}</p>}
    </>
  )
}
```

## Common Mistakes

**Guarding the route but not the function.** The mistake described above. If a server function reads or writes user data, the authorization check belongs in that function or in middleware it uses — never only in `beforeLoad`.

**Passing non-serializable values.** Server function inputs and outputs cross a network boundary, so they must be serializable. Dates, plain objects, arrays, and `FormData` work. Class instances with methods, `Map` and `Set` in some configurations, and streams of raw Node objects generally do not. The type checker flags most of these at compile time, which is one of the most valuable features of the system — don't fight it with `strict: false` unless you have a specific reason.

**Using `strict: false` reflexively.** It turns off the type-level serialization check so you can ship something that breaks in production. If you need it once for an untyped third-party value, use it once, in one place, and convert the value to something serializable before returning it.

**Hoisting `process.env` to module scope.** Covered above — read it inside the handler.

**Forgetting that a client call is a network call.** Server functions called during SSR resolve in-process. The same function called from a click handler pays the full cost of serialization, a network round trip, and deserialization. That's fine for a button click and wrong for something that fires on every keystroke.

**Assuming `useServerFn` is synchronous.** It returns a promise. If you need to show a pending state, track it yourself:

```tsx
const [isPending, setIsPending] = useState(false)

async function handleClick() {
  setIsPending(true)
  try {
    await toggle({ data: { id: taskId } })
  } finally {
    setIsPending(false)
  }
}
```

**Mixing server function calls and route loaders for the same data.** Pick one per read. If a loader already fetched the list, the component should read it from loader data rather than calling the server function again — otherwise you're making a second round trip for data you already have.

## What You've Learned

Server functions are TanStack Start's answer to the question of where server code lives in a React application, and the answer is: anywhere you want, with one caveat — the boundary is real.

The core idea to carry forward is that `createServerFn` is an RPC endpoint, not a function. Everything you already know about designing APIs applies:

- **Validate every input on the server.** The client is untrusted, whatever the types say.
- **Keep payloads serializable.** The type checker enforces this, which is a large class of production bugs removed for free.
- **Authorize where the request lands.** Route guards don't protect RPC endpoints; middleware does.
- **Choose the HTTP method deliberately.** `GET` puts its input in the URL.
- **Keep secrets inside handlers.** It's the one guarantee that's worth the whole abstraction.

The second thing worth carrying forward is a habit: when an abstraction hides a process boundary, write down what that boundary means for your code before you build on it. The framework removes the boilerplate; it doesn't remove the design decisions. You just have to make them explicitly, once, instead of discovering them in production.
