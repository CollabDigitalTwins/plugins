'use client'

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { ALTITUDE_BANDS, aircraftBand, feet, knots } from '../aircraft/altitude'
import { aircraftName } from '../map/aircraftFeatures'
import { PLANE_PATH } from '../map/icons'

import { MapPopup, PopupRow } from './MapPopup'

import type { Aircraft } from '../aircraft/states'
import type { FlightTrack } from '../hooks/useFlightTrack'
import type { Map as MapLibreMap } from 'maplibre-gl'

const FPM_PER_MPS = 196.85

function PlaneGlyph({ aircraft }: { aircraft: Aircraft }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" aria-hidden className="inline-block align-text-bottom" style={{ transform: `rotate(${aircraft.track}deg)` }}>
      <path d={PLANE_PATH} fill={ALTITUDE_BANDS[aircraftBand(aircraft)].color} stroke="#000000" strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  )
}

function climb(verticalRate: number): string {
  const fpm = Math.round((verticalRate * FPM_PER_MPS) / 50) * 50
  if (!fpm) return 'Level'
  return `${fpm > 0 ? 'Climbing' : 'Descending'} ${Math.abs(fpm).toLocaleString()} ft/min`
}

function TrackStatus({ showTracks, track }: { showTracks: boolean; track: FlightTrack }) {
  if (!showTracks) return <p className="mt-1 text-muted-foreground">Turn on “Flight track” in the Airplanes tool to see where it has flown.</p>
  if (track.loading) return <p className="mt-1 text-muted-foreground">Loading flight track…</p>
  if (track.error === 'not-found' || (!track.error && !track.waypoints.length)) return <p className="mt-1 text-muted-foreground">OpenSky has no track for this flight.</p>
  if (track.error) return <p className="mt-1 text-destructive">Flight track unavailable right now.</p>
  return null
}

interface AircraftPopupProps {
  map: MapLibreMap
  aircraft: Aircraft
  showTracks: boolean
  track: FlightTrack
  onClose: () => void
}

/** Details for the clicked aircraft, following it as it moves. */
export function AircraftPopup({ map, aircraft, showTracks, track, onClose }: AircraftPopupProps) {
  const reportAge = Math.max(0, Math.round(Date.now() / 1000 - aircraft.positionAt))
  const title = <span className="flex items-center gap-1"><PlaneGlyph aircraft={aircraft} />{aircraftName(aircraft)}</span>

  return (
    <MapPopup map={map} lon={aircraft.lon} lat={aircraft.lat} title={title} onClose={onClose}>
      <dl className="mt-1">
        <PopupRow label="Registered in">{aircraft.country || 'Unknown'}</PopupRow>
        {aircraft.onGround
          ? <PopupRow label="Status">On ground{aircraft.velocity ? ` · ${knots(aircraft.velocity)} kt` : ''}</PopupRow>
          : (
              <>
                <PopupRow label="Altitude">{feet(aircraft.altitude).toLocaleString()} ft</PopupRow>
                <PopupRow label="Vertical">{climb(aircraft.verticalRate)}</PopupRow>
                <PopupRow label="Ground speed">{knots(aircraft.velocity)} kt</PopupRow>
                <PopupRow label="Heading">{Math.round(aircraft.track)}°</PopupRow>
              </>
            )}
        {aircraft.squawk && <PopupRow label="Squawk">{aircraft.squawk}</PopupRow>}
        <PopupRow label="ICAO 24-bit">{aircraft.id}</PopupRow>
      </dl>
      <p className="mt-1 text-muted-foreground">Position reported {reportAge} s ago, projected along its track since.</p>
      <TrackStatus showTracks={showTracks} track={track} />
    </MapPopup>
  )
}
