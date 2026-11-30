---
title: "SQLite in WAL Mode as a Message Broker's Storage Engine"
description: "How SQLite’s write-ahead log fits Postbox’s workload, and what the broker gives up with synchronous=NORMAL."
date: 2025-07-30
minRead: 3
author:
  name: Sean Merriam
  to: /about
  avatar:
    src: /sean-merriam.png
    alt: Sean Merriam on GitHub
---

Postbox mostly does three things with its database. It puts a message in a mailbox, claims one, and eventually marks it complete or puts it back. Those writes are short. The question was whether they would get in the way of someone inspecting mailbox depth or opening the dead-letter queue.

## What WAL changes

In rollback-journal mode, SQLite can prepare a write while readers hold shared locks, but it needs an exclusive lock before writing changes back to the database file. In write-ahead logging (WAL) mode, the writer appends changes to a separate log. Each reader sees a snapshot built from the database and the committed WAL records visible when its read began. SQLite still allows one writer at a time. [SQLite WAL documentation](https://sqlite.org/wal.html)

Here’s the SQLx connection setup. This pool is intended for writes.

```rust
use std::{path::Path, time::Duration};

use sqlx::{
    sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous},
    SqlitePool,
};

pub async fn open_writer_pool(path: &Path) -> Result<SqlitePool, sqlx::Error> {
    let options = SqliteConnectOptions::new()
        .filename(path)
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .busy_timeout(Duration::from_secs(5));

    SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(options)
        .await
}
```

The single connection queues callers at the pool. If admin queries use that same pool, they wait there too. To take advantage of WAL’s reader concurrency, give those queries a separate connection or pool to the same local database. Keep read transactions short, since a long-lived snapshot can delay checkpoint progress and let the WAL grow. [SQLite checkpointing and concurrency](https://sqlite.org/wal.html#concurrency)

## What happens when the machine goes down

With WAL and `synchronous=NORMAL`, SQLite skips the WAL sync on most commits and syncs at checkpoint-related points. A process crash alone preserves committed transactions, but a power loss or operating-system crash can roll back recent commits. `FULL` adds a WAL sync after each commit. For a broker, that setting determines whether a message the publisher was told had been accepted might disappear after a machine failure. [SQLite synchronous settings](https://sqlite.org/pragma.html#pragma_synchronous)

Postbox’s write volume stayed within what a single writer could handle in my tests. I’d revisit the decision if writers spent most of their time waiting, or if the database needed to serve writers on multiple machines. That’s a different workload from the one I built Postbox for.
