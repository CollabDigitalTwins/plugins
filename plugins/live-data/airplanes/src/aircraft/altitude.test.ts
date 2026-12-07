// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { bandOf } from './altitude'

describe('bandOf', () => {
  it.each([
    [0, true, 0],
    [9000, true, 0],
    [0, false, 1],
    [3047, false, 1],
    [3048, false, 2],
    [6096, false, 3],
    [9143, false, 3],
    [9144, false, 4],
    [12000, false, 4],
  ])('puts %i m (on ground: %s) in band %i', (altitude, onGround, band) => {
    expect(bandOf(altitude, onGround)).toBe(band)
  })
})
