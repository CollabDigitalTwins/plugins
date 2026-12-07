// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { parseStates } from './states'

const STATE = ['39de4f', 'TVF875M ', 'France', 1791208490, 1791208497, 12.66, 52.55, 3870.96, false, 174.91, 90.34, -9.43, null, 4084.32, '1000', false, 0]

describe('parseStates', () => {
  it('reads a state vector into an aircraft', () => {
    expect(parseStates({ time: 1791208497, states: [STATE] })).toEqual({
      time: 1791208497,
      aircraft: [{
        id: '39de4f', callsign: 'TVF875M', country: 'France', lon: 12.66, lat: 52.55, altitude: 3871, onGround: false,
        velocity: 174.91, track: 90.34, verticalRate: -9.43, squawk: '1000', positionAt: 1791208490,
      }],
    })
  })

  it('falls back to geometric altitude and the response time', () => {
    const state = [...STATE]
    state[3] = null
    state[7] = null
    const [aircraft] = parseStates({ time: 5, states: [state] }).aircraft
    expect(aircraft.altitude).toBe(4084)
    expect(aircraft.positionAt).toBe(5)
  })

  it('drops aircraft without a position and tolerates a null state list', () => {
    const state = [...STATE]
    state[5] = null
    expect(parseStates({ time: 1, states: [state, 'junk'] }).aircraft).toEqual([])
    expect(parseStates({ time: 1, states: null }).aircraft).toEqual([])
  })
})
