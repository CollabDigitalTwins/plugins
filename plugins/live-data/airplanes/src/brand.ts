// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { AirportType } from './airportsapi/airports'

export const BRAND = '#0369a1'
export const BRAND_FILL = { backgroundColor: BRAND, color: '#ffffff' }

export const AIRPORT_COLOURS: Readonly<Record<AirportType, string>> = {
  large_airport: '#be123c',
  medium_airport: '#c2410c',
  small_airport: '#4d7c0f',
  heliport: '#6d28d9',
  seaplane_base: '#0e7490',
}
export const OTHER_AIRPORT_COLOUR = '#4b5563'
