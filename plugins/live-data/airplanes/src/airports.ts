// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { Aircraft } from './aircraft/states'

interface Position { lon: number; lat: number }

/** What the airport popup shows. */
export interface AirportDetails extends Position {
  name: string
  iata: string
  icao: string
  rows: readonly [string, string][]
  source: string
}

export const airportCodes = (airport: { iata: string; icao: string }) => [airport.iata, airport.icao].filter(Boolean).join(' · ')

const EARTH_RADIUS_KM = 6371
const toRadians = (degrees: number) => (degrees * Math.PI) / 180

export function distanceKm(from: Position, to: Position): number {
  const dLat = toRadians(to.lat - from.lat)
  const dLon = toRadians(to.lon - from.lon)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

export interface NearbyTraffic { onGround: number; airborne: number }

/** Aircraft within `radiusKm` of the airport, split by whether they report being on the ground. */
export function nearbyTraffic(airport: Position, aircraft: readonly Aircraft[], radiusKm: number): NearbyTraffic {
  const near = aircraft.filter(plane => distanceKm(airport, plane) <= radiusKm)
  const onGround = near.filter(plane => plane.onGround).length
  return { onGround, airborne: near.length - onGround }
}
