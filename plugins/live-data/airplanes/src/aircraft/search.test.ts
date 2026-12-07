// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { findAircraft } from './search'

import type { Aircraft } from './states'

const plane = (overrides: Partial<Aircraft>): Aircraft => ({
  id: 'c07b5a', callsign: 'ACA123', country: 'Canada', lon: 0, lat: 0, altitude: 10000, onGround: false,
  velocity: 0, track: 0, verticalRate: 0, squawk: '', positionAt: 0, ...overrides,
})

const fleet = [plane({}), plane({ id: 'a1b2c3', callsign: 'DAL45' }), plane({ id: '4ca7b1', callsign: '' })]

describe('findAircraft', () => {
  it('finds a plane by callsign, ignoring case and spaces', () => {
    expect(findAircraft(fleet, ' aca123 ')?.id).toBe('c07b5a')
  })

  it('finds a plane by ICAO24 address', () => {
    expect(findAircraft(fleet, 'A1B2C3')?.callsign).toBe('DAL45')
    expect(findAircraft(fleet, '4ca7b1')?.id).toBe('4ca7b1')
  })

  it('returns undefined for a code no plane in the feed has', () => {
    expect(findAircraft(fleet, 'WJA9')).toBeUndefined()
    expect(findAircraft(fleet, 'ACA')).toBeUndefined()
    expect(findAircraft(fleet, '')).toBeUndefined()
  })
})
