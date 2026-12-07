// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { airportCodes, type AirportDetails } from '../airports'

import type { FeatureCollection, Point } from 'geojson'

export const AIRPORT_TYPES = ['large_airport', 'medium_airport', 'small_airport', 'heliport', 'seaplane_base'] as const
export type AirportType = (typeof AIRPORT_TYPES)[number]

export interface ApiAirport {
  code: string
  name: string
  type: string
  iata: string
  icao: string
  lon: number
  lat: number
  elevationFt: number | null
}

export interface AirportPage { airports: ApiAirport[]; next: string | null }

interface Resource { id?: unknown; attributes?: Record<string, unknown> }

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export const apiAirportId = (airport: ApiAirport) => `api:${airport.code}`

export function typeLabel(type: string): string {
  const words = type.replace(/_/g, ' ')
  return words ? words[0].toUpperCase() + words.slice(1) : 'Unknown'
}

/** One airportsapi.com JSON:API airport resource, or null when it has no code or position. */
export function parseAirport(resource: unknown): ApiAirport | null {
  const { id, attributes } = (resource ?? {}) as Resource
  if (!attributes || typeof attributes.latitude !== 'number' || typeof attributes.longitude !== 'number') return null
  const code = text(attributes.code) || text(id)
  if (!code) return null
  return {
    code,
    name: text(attributes.name) || code,
    type: text(attributes.type),
    iata: text(attributes.iata_code),
    icao: text(attributes.icao_code),
    lon: attributes.longitude,
    lat: attributes.latitude,
    elevationFt: typeof attributes.elevation === 'number' ? attributes.elevation : null,
  }
}

export function parseAirportPage(body: unknown): AirportPage {
  const { data, links } = (body ?? {}) as { data?: unknown; links?: { next?: unknown } }
  const airports = Array.isArray(data) ? data.map(parseAirport).filter((airport): airport is ApiAirport => airport !== null) : []
  return { airports, next: typeof links?.next === 'string' ? links.next : null }
}

export function mergeAirports(lists: readonly (readonly ApiAirport[])[]): ApiAirport[] {
  const byCode = new Map<string, ApiAirport>()
  for (const list of lists) for (const airport of list) if (!byCode.has(airport.code)) byCode.set(airport.code, airport)
  return [...byCode.values()]
}

export function apiAirportFeatures(airports: readonly ApiAirport[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: airports.map(airport => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [airport.lon, airport.lat] },
      properties: { id: apiAirportId(airport), size: airport.type, label: `${airport.name}\n${airportCodes(airport) || airport.code}` },
    })),
  }
}

export function apiAirportDetails(airport: ApiAirport): AirportDetails {
  const rows: [string, string][] = [['Type', typeLabel(airport.type)]]
  if (airport.elevationFt !== null) rows.push(['Elevation', `${airport.elevationFt.toLocaleString()} ft`])
  return { ...airport, rows, source: 'airportsapi.com' }
}
