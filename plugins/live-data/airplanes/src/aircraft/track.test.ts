// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { ALTITUDE_BANDS } from './altitude'
import { parseTrack, trackFeatures } from './track'

import type { Aircraft } from './states'

const NOW: Aircraft = {
  id: 'a', callsign: '', country: '', lon: 3, lat: 3, altitude: 11000, onGround: false,
  velocity: 0, track: 0, verticalRate: 0, squawk: '', positionAt: 0,
}

describe('parseTrack', () => {
  it('reads [time, lat, lon, altitude, track, onGround] waypoints and skips ones without a position', () => {
    const json = { path: [[1, 48.7, 2.3, 0, 74, true], [2, null, 2.4, 300, 75, false], [3, 48.8, 2.5, null, 75, false]] }
    expect(parseTrack(json)).toEqual([
      { lon: 2.3, lat: 48.7, altitude: 0, onGround: true },
      { lon: 2.5, lat: 48.8, altitude: 0, onGround: false },
    ])
  })

  it('is empty for a body without a path', () => {
    expect(parseTrack(null)).toEqual([])
    expect(parseTrack({ path: 'x' })).toEqual([])
  })
})

describe('trackFeatures', () => {
  it('splits the line where the altitude band changes, joined at the change, and ends at the aircraft', () => {
    const waypoints = [
      { lon: 0, lat: 0, altitude: 0, onGround: true },
      { lon: 1, lat: 1, altitude: 1000, onGround: false },
      { lon: 2, lat: 2, altitude: 2000, onGround: false },
    ]
    const { features } = trackFeatures(waypoints, NOW)

    expect(features.map(feature => [feature.geometry.coordinates, feature.properties.color])).toEqual([
      [[[0, 0], [1, 1]], ALTITUDE_BANDS[0].color],
      [[[1, 1], [2, 2], [3, 3]], ALTITUDE_BANDS[1].color],
    ])
  })

  it('draws nothing for a single point', () => {
    expect(trackFeatures([], NOW).features).toEqual([])
  })
})
