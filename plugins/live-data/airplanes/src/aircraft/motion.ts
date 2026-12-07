// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { Aircraft } from './states'

type Point = [number, number]
export type Offsets = ReadonlyMap<string, Point>

const EARTH_RADIUS_M = 6_371_000
const MAX_EXTRAPOLATION_S = 120
const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI
const wrapLongitude = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180

/** Where the aircraft is now if it held its reported speed and track, for at most two minutes past its report. */
export function deadReckon(aircraft: Aircraft, nowSeconds: number): Point {
  const elapsed = Math.min(MAX_EXTRAPOLATION_S, Math.max(0, nowSeconds - aircraft.positionAt))
  const angular = (aircraft.velocity * elapsed) / EARTH_RADIUS_M
  if (!angular) return [aircraft.lon, aircraft.lat]

  const lat1 = toRadians(aircraft.lat)
  const bearing = toRadians(aircraft.track)
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing))
  const dLon = Math.atan2(Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1), Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2))
  return [wrapLongitude(aircraft.lon + toDegrees(dLon)), toDegrees(lat2)]
}

/** How far each drawn aircraft sits from where a new snapshot puts it, so it eases over instead of jumping. */
export function offsetsFrom(drawn: readonly Aircraft[], next: readonly Aircraft[], nowSeconds: number): Offsets {
  const previous = new Map(drawn.map(aircraft => [aircraft.id, aircraft]))
  const offsets = new Map<string, Point>()
  for (const aircraft of next) {
    const old = previous.get(aircraft.id)
    if (!old) continue
    const [lon, lat] = deadReckon(aircraft, nowSeconds)
    offsets.set(aircraft.id, [wrapLongitude(old.lon - lon), old.lat - lat])
  }
  return offsets
}

/** Each aircraft dead-reckoned to now, with `remaining` (1 to 0) of its snapshot offset still applied. */
export function positionsAt(aircraft: readonly Aircraft[], nowSeconds: number, offsets: Offsets, remaining: number): Aircraft[] {
  return aircraft.map(plane => {
    const [lon, lat] = deadReckon(plane, nowSeconds)
    const [dLon, dLat] = offsets.get(plane.id) ?? [0, 0]
    return { ...plane, lon: wrapLongitude(lon + dLon * remaining), lat: lat + dLat * remaining }
  })
}
