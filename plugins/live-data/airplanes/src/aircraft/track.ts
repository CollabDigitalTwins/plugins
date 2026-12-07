// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { ALTITUDE_BANDS, bandOf } from './altitude'

import type { Aircraft } from './states'
import type { FeatureCollection, LineString } from 'geojson'

export interface Waypoint { lon: number; lat: number; altitude: number; onGround: boolean }

type TrackFeatures = FeatureCollection<LineString, { color: string }>

// Waypoint order: https://openskynetwork.github.io/opensky-api/rest.html#track-by-aircraft
function toWaypoint(entry: unknown): Waypoint | null {
  if (!Array.isArray(entry)) return null
  const [, lat, lon, altitude, , onGround] = entry as unknown[]
  if (typeof lon !== 'number' || typeof lat !== 'number') return null
  return { lon, lat, altitude: typeof altitude === 'number' ? altitude : 0, onGround: onGround === true }
}

/** The flown path in an OpenSky `/tracks/all` response, oldest first. */
export function parseTrack(json: unknown): Waypoint[] {
  const path = (json as { path?: unknown } | null)?.path
  return Array.isArray(path) ? path.map(toWaypoint).filter(waypoint => waypoint !== null) : []
}

const line = (coordinates: [number, number][], band: number): TrackFeatures['features'][number] =>
  ({ type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { color: ALTITUDE_BANDS[band].color } })

/** The track as one line per run of waypoints in the same altitude band, ending at the aircraft as drawn. */
export function trackFeatures(waypoints: readonly Waypoint[], aircraft: Aircraft | undefined): TrackFeatures {
  const points = aircraft ? [...waypoints, aircraft] : waypoints
  const features: TrackFeatures['features'] = []
  let run: [number, number][] = []
  let runBand = -1

  for (const point of points) {
    const band = bandOf(point.altitude, point.onGround)
    const coordinate: [number, number] = [point.lon, point.lat]
    if (band !== runBand) {
      if (run.length) features.push(line([...run, coordinate], runBand))
      run = []
      runBand = band
    }
    run.push(coordinate)
  }
  if (run.length > 1) features.push(line(run, runBand))
  return { type: 'FeatureCollection', features }
}
