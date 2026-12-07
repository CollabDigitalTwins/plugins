// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { aircraftBand } from './altitude'

import type { Aircraft } from './states'

export interface Filters { country: string | null; hiddenBands: readonly number[] }

export const NO_FILTERS: Filters = { country: null, hiddenBands: [] }

export function isShown(aircraft: Aircraft, { country, hiddenBands }: Filters): boolean {
  if (country && aircraft.country !== country) return false
  return !hiddenBands.includes(aircraftBand(aircraft))
}

/** Aircraft per country of registration, busiest first. */
export function countByCountry(aircraft: readonly Aircraft[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const { country } of aircraft) if (country) counts.set(country, (counts.get(country) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}
