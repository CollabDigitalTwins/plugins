// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { nextPollDelay, startPolling } from './polling'

describe('nextPollDelay', () => {
  it.each([
    [null, 1000],
    ['unavailable', 1000],
    ['not-found', 1000],
    ['rate-limited', 4000],
    ['rejected', null],
  ] as const)('after %s waits %s', (error, delay) => {
    expect(nextPollDelay(1000, error)).toBe(delay)
  })
})

describe('startPolling', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('polls again after each delay until stopped', async () => {
    const poll = vi.fn().mockResolvedValue(null)
    const stop = startPolling(1000, poll)

    await vi.advanceTimersByTimeAsync(2500)
    expect(poll).toHaveBeenCalledTimes(3)

    stop()
    await vi.advanceTimersByTimeAsync(5000)
    expect(poll).toHaveBeenCalledTimes(3)
  })

  it('stops on rejected credentials', async () => {
    const poll = vi.fn().mockResolvedValue('rejected')
    startPolling(1000, poll)

    await vi.advanceTimersByTimeAsync(5000)
    expect(poll).toHaveBeenCalledTimes(1)
  })
})
