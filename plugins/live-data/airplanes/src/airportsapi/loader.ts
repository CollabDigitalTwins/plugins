// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { fetchAirportPage, firstPageUrl } from './client'

import type { AirportPage, AirportType, ApiAirport } from './airports'

export interface AirportSet { country: string | null; type: AirportType }

interface Progress { airports: ApiAirport[]; next: string | null }

type FetchPage = (url: string, signal: AbortSignal) => Promise<AirportPage>

export const airportSetKey = ({ country, type }: AirportSet) => `${country ?? 'world'}/${type}`

/** Loads airport sets page by page; a load that stops part-way resumes from the page it stopped at. */
export function createAirportLoader(fetchPage: FetchPage = fetchAirportPage) {
  const progress = new Map<string, Progress>()

  const entry = (set: AirportSet): Progress => {
    const key = airportSetKey(set)
    const existing = progress.get(key)
    if (existing) return existing
    const fresh = { airports: [], next: firstPageUrl(set.country, set.type) }
    progress.set(key, fresh)
    return fresh
  }

  async function load(set: AirportSet, signal: AbortSignal, onPage: () => void): Promise<ApiAirport[]> {
    const current = entry(set)
    while (current.next) {
      const page = await fetchPage(current.next, signal)
      signal.throwIfAborted()
      current.airports = [...current.airports, ...page.airports]
      current.next = page.next
      onPage()
    }
    return current.airports
  }

  const loaded = (set: AirportSet): readonly ApiAirport[] => progress.get(airportSetKey(set))?.airports ?? []

  return { load, loaded }
}

export const airportLoader = createAirportLoader()
