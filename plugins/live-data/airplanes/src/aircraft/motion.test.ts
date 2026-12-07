// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { deadReckon, offsetsFrom, positionsAt } from './motion'

import type { Aircraft } from './states'

const plane = (overrides: Partial<Aircraft> = {}): Aircraft => ({
  id: 'a', callsign: '', country: '', lon: -75, lat: 45, altitude: 10000, onGround: false,
  velocity: 250, track: 90, verticalRate: 0, squawk: '', positionAt: 1000, ...overrides,
})

describe('deadReckon', () => {
  it('stays put at its report time and when stationary', () => {
    expect(deadReckon(plane(), 1000)).toEqual([-75, 45])
    expect(deadReckon(plane({ velocity: 0 }), 1060)).toEqual([-75, 45])
  })

  it('moves along its track at its speed', () => {
    const [lon, lat] = deadReckon(plane({ track: 0 }), 1040)
    expect(lon).toBeCloseTo(-75, 6)
    expect(lat - 45).toBeCloseTo(10_000 / 111_195, 4)

    const [east] = deadReckon(plane(), 1040)
    expect(east).toBeGreaterThan(-75)
  })

  it('stops extrapolating two minutes after the report', () => {
    expect(deadReckon(plane(), 1000 + 600)).toEqual(deadReckon(plane(), 1000 + 120))
  })

  it('wraps across the antimeridian', () => {
    const [lon] = deadReckon(plane({ lon: 179.99, lat: 0 }), 1100)
    expect(lon).toBeLessThan(-179)
  })
})

describe('easing onto a new snapshot', () => {
  it('starts where the aircraft was drawn and ends on the new report', () => {
    const drawn = [plane({ lon: -74.9, lat: 45.1 })]
    const next = [plane({ velocity: 0 }), plane({ id: 'new', velocity: 0 })]
    const offsets = offsetsFrom(drawn, next, 1000)

    const [start, fresh] = positionsAt(next, 1000, offsets, 1)
    expect(start.lon).toBeCloseTo(-74.9, 9)
    expect(start.lat).toBeCloseTo(45.1, 9)
    expect([fresh.lon, fresh.lat]).toEqual([-75, 45])

    const [end] = positionsAt(next, 1000, offsets, 0)
    expect([end.lon, end.lat]).toEqual([-75, 45])
  })

  it('takes the short way across the antimeridian', () => {
    const offsets = offsetsFrom([plane({ lon: 179.9 })], [plane({ lon: -179.9, velocity: 0 })], 1000)
    expect(offsets.get('a')?.[0]).toBeCloseTo(-0.2, 9)
  })
})
