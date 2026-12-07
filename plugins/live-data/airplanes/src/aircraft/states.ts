// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

export interface Aircraft {
  id: string
  callsign: string
  country: string
  lon: number
  lat: number
  /** Metres, barometric where reported. */
  altitude: number
  onGround: boolean
  /** Metres per second over ground. */
  velocity: number
  /** Degrees clockwise from north. */
  track: number
  verticalRate: number
  squawk: string
  /** Unix seconds of the reported position. */
  positionAt: number
}

export interface Snapshot { time: number; aircraft: Aircraft[] }

type StateVector = unknown[]

const num = (value: unknown, fallback = 0) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)
const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

// Field order: https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
function toAircraft(state: StateVector, time: number): Aircraft | null {
  const [icao24, callsign, country, timePosition, , lon, lat, baroAltitude, onGround, velocity, track, verticalRate, , geoAltitude, squawk] = state
  if (typeof icao24 !== 'string' || typeof lon !== 'number' || typeof lat !== 'number') return null
  return {
    id: icao24,
    callsign: str(callsign),
    country: str(country),
    lon,
    lat,
    altitude: Math.round(num(baroAltitude, num(geoAltitude))),
    onGround: onGround === true,
    velocity: num(velocity),
    track: num(track),
    verticalRate: num(verticalRate),
    squawk: str(squawk),
    positionAt: num(timePosition, time),
  }
}

/** The aircraft with a position in an OpenSky `/states/all` response. */
export function parseStates(json: unknown): Snapshot {
  const body = (json ?? {}) as { time?: unknown; states?: unknown }
  const time = num(body.time, Date.now() / 1000)
  const states = Array.isArray(body.states) ? (body.states as unknown[]).filter(Array.isArray) : []
  return { time, aircraft: states.map(state => toAircraft(state, time)).filter(aircraft => aircraft !== null) }
}
