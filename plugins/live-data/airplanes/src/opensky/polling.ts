// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { FeedErrorKind } from './feeds'

const RATE_LIMIT_FACTOR = 4

/** How long to wait before the next poll, or null to stop until the credentials change. */
export function nextPollDelay(baseMs: number, error: FeedErrorKind | null): number | null {
  if (error === 'rejected') return null
  return error === 'rate-limited' ? baseMs * RATE_LIMIT_FACTOR : baseMs
}

/** Runs `poll` now and again after each `nextPollDelay`; returns a stop function. */
export function startPolling(baseMs: number, poll: () => Promise<FeedErrorKind | null>): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  const run = async () => {
    const delay = nextPollDelay(baseMs, await poll())
    if (!stopped && delay !== null) timer = setTimeout(() => void run(), delay)
  }

  void run()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}
