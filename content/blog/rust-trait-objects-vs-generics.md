---
title: "Trait Objects vs Generics for a Pluggable Storage Backend"
description: "Why Postbox hides its SQLite and in-memory stores behind a Rust trait object."
date: 2025-09-08
minRead: 3
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

I wanted Postbox to use SQLite in production and an in-memory store in tests. Both could implement `MailboxStore`. The part I had to decide was how much of the rest of the broker needed to know which implementation it was using.

## Where the type parameter goes

The generic version starts out small.

```rust
pub struct Broker<S: MailboxStore> {
    store: S,
}

impl<S: MailboxStore> Broker<S> {
    pub async fn enqueue(&self, msg: Message) -> Result<()> {
        self.store.insert(msg).await
    }
}
```

If `AgentRuntime` stores a `Broker<S>` and supports the same range of stores, it also needs to carry `S`. A `Supervisor` that stores those runtimes may need it too. A type can always choose a concrete store, and a test suite can share generic assertions by calling the same helper with two concrete implementations. The cost for Postbox was having to make those choices in code that only wanted to enqueue and claim messages.

## Keeping the store behind the broker

I put the trait object inside `Broker`, which gave the gRPC service, the MCP tool layer, and the sweeper one broker type to work with.

```rust
use async_trait::async_trait;

#[async_trait]
pub trait MailboxStore: Send + Sync {
    async fn insert(&self, msg: Message) -> Result<()>;
    async fn claim(&self, agent_id: &str) -> Result<Option<Message>>;
}

pub struct Broker {
    store: Box<dyn MailboxStore>,
}

impl Broker {
    pub async fn enqueue(&self, msg: Message) -> Result<()> {
        self.store.insert(msg).await
    }
}
```

Native `async fn` works in traits used through generics. Methods callable through `dyn MailboxStore` have stricter rules: they can’t use type parameters or return the opaque future that native `async fn` produces. Here `async_trait` rewrites each method to return a boxed future. Apply the macro to the implementation blocks too. [Rust’s dyn compatibility rules](https://doc.rust-lang.org/reference/items/traits.html#dyn-compatibility) · [async-trait documentation](https://docs.rs/async-trait/latest/async_trait/)

The boxed form adds dynamic dispatch, and the macro adds boxed futures for the async methods. I was willing to pay that cost on operations that already wait on storage. If the caller needs the concrete type or the methods sit on a CPU-bound hot path, I’d start with the generic version and measure before changing it.
