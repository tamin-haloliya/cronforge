# cronforge

A distributed job scheduler and execution platform. Users define jobs
(send an email, call a webhook, run a handler) and choose when they
run. The platform schedules them reliably, executes them on workers,
retries failures, and records every run.

## Features

- **Three schedule types:** one-time, fixed interval (e.g. every 3
  hours until a given end date), and cron expressions with time zone
  support
- **Reliable scheduling:** job state lives in PostgreSQL, and
  `FOR UPDATE SKIP LOCKED` lets multiple scheduler instances run at
  once without picking up the same job twice
- **Retries with exponential backoff** and a dead-letter state for
  jobs that keep failing
- **Execution tracking:** every run is recorded with its status
  (queued, running, success, failed), timing, and output
- **Misfire handling:** configurable policy (skip or catch up) for
  runs missed while the scheduler was down
- **Crash recovery:** worker leases and heartbeats, with a reaper
  that re-queues work from crashed workers
- **Pluggable handlers:** add a new job type by implementing a
  `JobHandler` interface
- **Readable schedules:** cron expressions are validated on creation
  and returned with a plain-English description and the next run times

## How it works

1. A job is created through the REST API, and its `next_run_at` is
   computed from its schedule.
2. Scheduler instances look for jobs whose `next_run_at` is due. They
   lock them with `SKIP LOCKED`, create an execution record, hand
   them off to workers, and compute the next run.
3. Workers execute the job through its handler, update the
   execution status, and retry with backoff on failure.

## Tech stack

- **NestJS** and **TypeScript**
- **PostgreSQL** for job definitions, scheduling state, and executions
- **MongoDB** for execution logs and run output
- **Docker** and Docker Compose for local development
- **GitHub Actions** for CI (lint, tests, build)

## Status

Work in progress. Currently building the core: job creation,
the scheduler loop, and execution tracking.

## Roadmap

- [ ] Project setup
- [ ] One-time jobs and scheduler loop
- [ ] Execution history and retries
- [ ] Interval and cron jobs
- [ ] Multi-instance safe scheduling
- [ ] Separate worker process
- [ ] Leases, heartbeats, and crash recovery
- [ ] Metrics and dashboard
