// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { parseAirport, parseAirportPage, type AirportPage, type AirportType, type ApiAirport } from './airports'

import type { Country } from './countries'

const API = 'https://airportsapi.com/api'
const PAGE_SIZE = '100'
const TIMEOUT_MS = 20_000

export type AirportsApiErrorKind = 'rate-limited' | 'unavailable'

export class AirportsApiError extends Error {
  constructor(readonly kind: AirportsApiErrorKind) {
    super(kind)
  }
}

const onApi = (url: string | null) => url?.startsWith(`${API}/`) ?? false

export function firstPageUrl(country: string | null, type: AirportType): string {
  const path = country ? `/countries/${encodeURIComponent(country)}/airports` : '/airports'
  return `${API}${path}?${new URLSearchParams({ 'filter[type]': type, 'page[size]': PAGE_SIZE })}`
}

/** GETs `url` from airportsapi.com straight from the browser (no key, open CORS); null on 404. */
async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) })
  } catch (error) {
    if (signal.aborted) throw error
    throw new AirportsApiError('unavailable')
  }

  if (response.status === 404) return null
  if (response.status === 429) throw new AirportsApiError('rate-limited')
  if (!response.ok) throw new AirportsApiError('unavailable')
  return response.json() as Promise<unknown>
}

export async function fetchAirportPage(url: string, signal: AbortSignal): Promise<AirportPage> {
  if (!onApi(url)) throw new AirportsApiError('unavailable')
  const page = parseAirportPage(await getJson(url, signal))
  return { airports: page.airports, next: onApi(page.next) ? page.next : null }
}

/** The airport with this IATA or ICAO code, or null when airportsapi.com has none. */
export async function lookupAirport(code: string, signal: AbortSignal): Promise<ApiAirport | null> {
  const body = await getJson(`${API}/airports/${encodeURIComponent(code.trim().toUpperCase())}`, signal) as { data?: unknown } | null
  return body ? parseAirport(body.data) : null
}

export async function fetchCountries(signal: AbortSignal): Promise<Country[]> {
  const countries: Country[] = []
  let url: string | null = `${API}/countries?${new URLSearchParams({ 'page[size]': PAGE_SIZE })}`
  while (url) {
    const { data, links } = (await getJson(url, signal) ?? {}) as { data?: unknown; links?: { next?: unknown } }
    for (const row of Array.isArray(data) ? data as { attributes?: { code?: unknown; name?: unknown } }[] : []) {
      const { code, name } = row.attributes ?? {}
      if (typeof code === 'string' && typeof name === 'string') countries.push({ code, name })
    }
    url = typeof links?.next === 'string' && onApi(links.next) ? links.next : null
  }
  return countries
}
