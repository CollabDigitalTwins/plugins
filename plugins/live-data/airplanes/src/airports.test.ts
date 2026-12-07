// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { airportCodes, distanceKm, nearbyTraffic } from './airports'

import type { Aircraft } from './aircraft/states'

const OTTAWA = { iata: 'YOW', icao: 'CYOW', lon: -75.669, lat: 45.3225 }

const plane = (overrides: Partial<Aircraft>): Aircraft => ({
  id: 'a', callsign: '', country: '', lon: OTTAWA.lon, lat: OTTAWA.lat, altitude: 0, onGround: false,
  velocity: 0, track: 0, verticalRate: 0, squawk: '', positionAt: 0, ...overrides,
})

describe('airports', () => {
  it('joins the codes it has', () => {
    expect(airportCodes(OTTAWA)).toBe('YOW · CYOW')
    expect(airportCodes({ ...OTTAWA, iata: '' })).toBe('CYOW')
  })

  it('measures great-circle distance', () => {
    expect(distanceKm(OTTAWA, { lon: -73.7408, lat: 45.4706 })).toBeCloseTo(151, 0)
  })

  it('counts nearby traffic on the ground and in the air', () => {
    const traffic = [plane({ onGround: true }), plane({ lat: OTTAWA.lat + 0.1 }), plane({ lat: OTTAWA.lat + 1 })]
    expect(nearbyTraffic(OTTAWA, traffic, 20)).toEqual({ onGround: 1, airborne: 1 })
  })
})
