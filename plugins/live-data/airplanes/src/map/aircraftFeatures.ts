// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { aircraftBand } from '../aircraft/altitude'

import { planeIconId } from './icons'

import type { Aircraft } from '../aircraft/states'
import type { FeatureCollection, Point } from 'geojson'

export const aircraftName = (aircraft: Aircraft) => aircraft.callsign || aircraft.id.toUpperCase()

export function aircraftFeatures(aircraft: readonly Aircraft[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: aircraft.map(plane => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [plane.lon, plane.lat] },
      properties: { id: plane.id, icon: planeIconId(aircraftBand(plane)), track: plane.track, label: aircraftName(plane) },
    })),
  }
}
