// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it, vi } from 'vitest'

import { AirportsApiError, firstPageUrl } from './client'
import { createAirportLoader, type AirportSet } from './loader'

import type { AirportPage, ApiAirport } from './airports'

const airport = (code: string): ApiAirport => ({ code, name: code, type: 'large_airport', iata: '', icao: '', lon: 0, lat: 0, elevationFt: null })
const WORLD_LARGE: AirportSet = { country: null, type: 'large_airport' }
const FIRST = firstPageUrl(null, 'large_airport')
const signal = new AbortController().signal

describe('createAirportLoader', () => {
  it('walks every page and keeps the result for later calls', async () => {
    const fetchPage = vi.fn<(url: string, signal: AbortSignal) => Promise<AirportPage>>()
      .mockResolvedValueOnce({ airports: [airport('A')], next: 'page-2' })
      .mockResolvedValueOnce({ airports: [airport('B')], next: null })
    const loader = createAirportLoader(fetchPage)
    const onPage = vi.fn()

    expect((await loader.load(WORLD_LARGE, signal, onPage)).map(a => a.code)).toEqual(['A', 'B'])
    expect(fetchPage.mock.calls.map(([url]) => url)).toEqual([FIRST, 'page-2'])
    expect(onPage).toHaveBeenCalledTimes(2)

    await loader.load(WORLD_LARGE, signal, onPage)
    expect(fetchPage).toHaveBeenCalledTimes(2)
    expect(loader.loaded(WORLD_LARGE)).toHaveLength(2)
  })

  it('resumes from the page that failed', async () => {
    const fetchPage = vi.fn<(url: string, signal: AbortSignal) => Promise<AirportPage>>()
      .mockResolvedValueOnce({ airports: [airport('A')], next: 'page-2' })
      .mockRejectedValueOnce(new AirportsApiError('rate-limited'))
      .mockResolvedValueOnce({ airports: [airport('B')], next: null })
    const loader = createAirportLoader(fetchPage)

    await expect(loader.load(WORLD_LARGE, signal, () => {})).rejects.toMatchObject({ kind: 'rate-limited' })
    expect(loader.loaded(WORLD_LARGE).map(a => a.code)).toEqual(['A'])

    expect((await loader.load(WORLD_LARGE, signal, () => {})).map(a => a.code)).toEqual(['A', 'B'])
    expect(fetchPage.mock.calls.map(([url]) => url)).toEqual([FIRST, 'page-2', 'page-2'])
  })

  it('drops a page that arrives after the load was aborted', async () => {
    const controller = new AbortController()
    const fetchPage = vi.fn(async () => {
      controller.abort()
      return { airports: [airport('A')], next: null }
    })
    const loader = createAirportLoader(fetchPage)

    await expect(loader.load(WORLD_LARGE, controller.signal, () => {})).rejects.toThrow()
    expect(loader.loaded(WORLD_LARGE)).toEqual([])
  })

  it('keeps each country and type apart', async () => {
    const fetchPage = vi.fn(async (url: string) => ({ airports: [airport(url.includes('CA') ? 'CA' : 'WORLD')], next: null }))
    const loader = createAirportLoader(fetchPage)

    await loader.load({ country: 'CA', type: 'large_airport' }, signal, () => {})
    expect(loader.loaded({ country: 'CA', type: 'large_airport' }).map(a => a.code)).toEqual(['CA'])
    expect(loader.loaded(WORLD_LARGE)).toEqual([])
    expect(loader.loaded({ country: 'CA', type: 'heliport' })).toEqual([])
  })
})
