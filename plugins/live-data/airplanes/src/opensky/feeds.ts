// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

export type FeedName = 'states' | 'tracks'
export type FeedErrorKind = 'rejected' | 'rate-limited' | 'not-found' | 'unavailable'

export class FeedError extends Error {
  constructor(readonly kind: FeedErrorKind) {
    super(kind)
  }
}

const TIMEOUT_MS = 20_000

export function errorKind(status: number): FeedErrorKind {
  if (status === 401 || status === 403) return 'rejected'
  if (status === 429) return 'rate-limited'
  if (status === 404) return 'not-found'
  return 'unavailable'
}

/** Reads an OpenSky feed through the platform's allowlisted plugin proxy, anonymously when `token` is null. */
export async function fetchFeed(feed: FeedName, token: string | null, signal: AbortSignal, query: Record<string, string> = {}): Promise<unknown> {
  const search = new URLSearchParams(query).toString()
  let response: Response
  try {
    response = await fetch(`/api/plugins/airplanes/proxy/${feed}${search ? `?${search}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    })
  } catch {
    throw new FeedError('unavailable')
  }

  if (!response.ok) throw new FeedError(errorKind(response.status))
  return response.json() as Promise<unknown>
}
