'use client'

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { nearbyTraffic, type AirportDetails } from '../airports'

import { MapPopup, PopupRow } from './MapPopup'

import type { Aircraft } from '../aircraft/states'
import type { Map as MapLibreMap } from 'maplibre-gl'

const NEARBY_KM = 20

interface AirportPopupProps {
  map: MapLibreMap
  airport: AirportDetails
  /** Null while live aircraft are hidden, so no traffic count is shown. */
  aircraft: readonly Aircraft[] | null
  onClose: () => void
}

/** Details for the clicked airport, with the live traffic around it when aircraft are shown. */
export function AirportPopup({ map, airport, aircraft, onClose }: AirportPopupProps) {
  const traffic = aircraft ? nearbyTraffic(airport, aircraft, NEARBY_KM) : null

  return (
    <MapPopup map={map} lon={airport.lon} lat={airport.lat} title={airport.name} onClose={onClose}>
      <dl className="mt-1">
        {airport.iata && <PopupRow label="IATA">{airport.iata}</PopupRow>}
        {airport.icao && <PopupRow label="ICAO">{airport.icao}</PopupRow>}
        {airport.rows.map(([label, value]) => <PopupRow key={label} label={label}>{value}</PopupRow>)}
        <PopupRow label="Coordinates">{airport.lat.toFixed(4)}, {airport.lon.toFixed(4)}</PopupRow>
        {traffic && <PopupRow label={`Within ${NEARBY_KM} km now`}>{traffic.airborne} airborne · {traffic.onGround} on ground</PopupRow>}
      </dl>
      <p className="mt-1 text-muted-foreground">Source: {airport.source}</p>
    </MapPopup>
  )
}
