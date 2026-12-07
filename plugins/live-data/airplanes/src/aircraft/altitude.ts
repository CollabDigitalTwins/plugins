// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { Aircraft } from './states'

export interface AltitudeBand { color: string; label: string }

/** Light fills so the black-outlined planes stand out on imagery; labelled in feet as pilots read them. */
export const ALTITUDE_BANDS: readonly AltitudeBand[] = [
  { color: '#e5e7eb', label: 'On ground' },
  { color: '#fde68a', label: 'Below 10,000 ft' },
  { color: '#a7f3d0', label: '10,000–20,000 ft' },
  { color: '#a5f3fc', label: '20,000–30,000 ft' },
  { color: '#ddd6fe', label: '30,000 ft and above' },
]

const BAND_CEILINGS_M = [3048, 6096, 9144]

export function bandOf(altitude: number, onGround: boolean): number {
  if (onGround) return 0
  const below = BAND_CEILINGS_M.findIndex(ceiling => altitude < ceiling)
  return below === -1 ? BAND_CEILINGS_M.length + 1 : below + 1
}

export const aircraftBand = (aircraft: Aircraft) => bandOf(aircraft.altitude, aircraft.onGround)

export const feet = (metres: number) => Math.round(metres * 3.28084)
export const knots = (metresPerSecond: number) => Math.round(metresPerSecond * 1.94384)
