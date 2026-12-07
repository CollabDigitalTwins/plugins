// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { Aircraft } from './states'

/** The plane in the feed whose callsign or ICAO24 address is exactly `code`, in any case. */
export function findAircraft(aircraft: readonly Aircraft[], code: string): Aircraft | undefined {
  const wanted = code.trim().toUpperCase()
  if (!wanted) return undefined
  return aircraft.find(plane => plane.callsign.toUpperCase() === wanted || plane.id.toUpperCase() === wanted)
}
