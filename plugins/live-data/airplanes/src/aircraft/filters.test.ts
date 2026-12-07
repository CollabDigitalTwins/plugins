// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { countByCountry, isShown } from './filters'

import type { Aircraft } from './states'

const plane = (overrides: Partial<Aircraft>): Aircraft => ({
  id: 'a', callsign: '', country: 'Canada', lon: 0, lat: 0, altitude: 10000, onGround: false,
  velocity: 0, track: 0, verticalRate: 0, squawk: '', positionAt: 0, ...overrides,
})

describe('isShown', () => {
  it('keeps only the chosen country', () => {
    expect(isShown(plane({}), { country: 'Canada', hiddenBands: [] })).toBe(true)
    expect(isShown(plane({ country: 'France' }), { country: 'Canada', hiddenBands: [] })).toBe(false)
  })

  it('hides switched-off altitude bands', () => {
    expect(isShown(plane({}), { country: null, hiddenBands: [4] })).toBe(false)
    expect(isShown(plane({ onGround: true }), { country: null, hiddenBands: [4] })).toBe(true)
  })
})

describe('countByCountry', () => {
  it('counts busiest first, then by name, skipping blanks', () => {
    const fleet = [plane({ country: 'France' }), plane({}), plane({ country: 'Brazil' }), plane({}), plane({ country: '' })]
    expect(countByCountry(fleet)).toEqual([['Canada', 2], ['Brazil', 1], ['France', 1]])
  })
})
