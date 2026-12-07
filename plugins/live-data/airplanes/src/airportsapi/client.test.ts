// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { afterEach, describe, expect, it, vi } from 'vitest'

import { AirportsApiError, fetchAirportPage, fetchCountries, firstPageUrl, lookupAirport } from './client'

const API = 'https://airportsapi.com/api'
const signal = new AbortController().signal

const respond = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status })
const airportRow = (code: string) => ({ id: code, attributes: { name: code, code, type: 'large_airport', latitude: 1, longitude: 2 } })

function mockFetch(...responses: Response[]) {
  const fetchMock = vi.fn<typeof fetch>()
  for (const response of responses) fetchMock.mockResolvedValueOnce(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => { vi.unstubAllGlobals() })

describe('firstPageUrl', () => {
  it('asks for one airport type, 100 at a time, worldwide or in one country', () => {
    expect(firstPageUrl(null, 'large_airport')).toBe(`${API}/airports?filter%5Btype%5D=large_airport&page%5Bsize%5D=100`)
    expect(firstPageUrl('CA', 'heliport')).toBe(`${API}/countries/CA/airports?filter%5Btype%5D=heliport&page%5Bsize%5D=100`)
  })
})

describe('fetchAirportPage', () => {
  it('returns the airports and the next page on airportsapi.com', async () => {
    const next = `${API}/airports?page%5Bcursor%5D=abc`
    mockFetch(respond(200, { data: [airportRow('CYOW')], links: { next } }))
    const page = await fetchAirportPage(firstPageUrl(null, 'large_airport'), signal)
    expect(page.airports.map(airport => airport.code)).toEqual(['CYOW'])
    expect(page.next).toBe(next)
  })

  it('never follows a next link off airportsapi.com', async () => {
    mockFetch(respond(200, { data: [], links: { next: 'https://elsewhere.example/api/airports' } }))
    expect((await fetchAirportPage(firstPageUrl(null, 'large_airport'), signal)).next).toBeNull()
  })

  it('refuses to fetch a URL off airportsapi.com', async () => {
    const fetchMock = mockFetch()
    await expect(fetchAirportPage('https://elsewhere.example/api/airports', signal)).rejects.toEqual(new AirportsApiError('unavailable'))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [429, 'rate-limited'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ] as const)('reports HTTP %s as %s', async (status, kind) => {
    mockFetch(respond(status))
    await expect(fetchAirportPage(firstPageUrl(null, 'large_airport'), signal)).rejects.toMatchObject({ kind })
  })

  it('reports a network failure as unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')))
    await expect(fetchAirportPage(firstPageUrl(null, 'large_airport'), signal)).rejects.toMatchObject({ kind: 'unavailable' })
  })
})

describe('lookupAirport', () => {
  it('looks a code up in upper case', async () => {
    const fetchMock = mockFetch(respond(200, { data: airportRow('CYOW') }))
    expect((await lookupAirport(' yow ', signal))?.code).toBe('CYOW')
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/airports/YOW`)
  })

  it('returns null for an unknown code', async () => {
    mockFetch(respond(404))
    expect(await lookupAirport('ZZZZ9', signal)).toBeNull()
  })
})

describe('fetchCountries', () => {
  it('walks every page of countries', async () => {
    const country = (code: string, name: string) => ({ id: code, attributes: { code, name } })
    mockFetch(
      respond(200, { data: [country('CA', 'Canada')], links: { next: `${API}/countries?page%5Bcursor%5D=1` } }),
      respond(200, { data: [country('US', 'United States'), { id: 'bad' }], links: { next: null } }),
    )
    expect(await fetchCountries(signal)).toEqual([{ code: 'CA', name: 'Canada' }, { code: 'US', name: 'United States' }])
  })
})
