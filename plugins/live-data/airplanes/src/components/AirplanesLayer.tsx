'use client'

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { usePluginDataset } from '@collabdt/core/plugins-sdk/data'

import { isShown } from '../aircraft/filters'
import { trackFeatures } from '../aircraft/track'
import { apiAirportDetails, apiAirportFeatures, apiAirportId, mergeAirports, type ApiAirport } from '../airportsapi/airports'
import { AIRPORT_COLOURS, BRAND, OTHER_AIRPORT_COLOUR } from '../brand'
import { LIVE_AIRCRAFT } from '../dataset'
import { useAircraftPolling } from '../hooks/useAircraftPolling'
import { useApiAirportLoading } from '../hooks/useApiAirportLoading'
import { useCountryCode } from '../hooks/useCountryCode'
import { useFlightTrack } from '../hooks/useFlightTrack'
import { useLiveAircraft } from '../hooks/useLiveAircraft'
import { aircraftFeatures } from '../map/aircraftFeatures'
import { planeIcons } from '../map/icons'
import { useGeoJsonLayer } from '../map/useGeoJsonLayer'
import { useAirportLayers, useApiAirportStatus, useFeedStatus, useFilters, useHighlightedAircraft, useOpenAircraft, useOpenAirport, useOverlays, useSearchedAirport } from '../state'

import { AircraftPopup } from './AircraftPopup'
import { AirportPopup } from './AirportPopup'

import type { AirportSet } from '../airportsapi/loader'
import type { MapToolProps } from '@collabdt/plugin-kit/types/map'
import type { FeatureCollection } from 'geojson'
import type { ExpressionSpecification, LayerSpecification, MapGeoJSONFeature, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
const PLANE_LABEL_LAYER = 'airplanes-aircraft-label'
const PLANE_HIGHLIGHT_LAYER = 'airplanes-aircraft-highlight'
const HIGHLIGHT_MS = 8000
const HIGHLIGHT_FADE_MS = 1000
const AIRPORT_LABEL_LAYER = 'airplanes-airport-label'
const LABEL_PAINT = { 'text-color': '#111827', 'text-halo-color': '#ffffff', 'text-halo-width': 2 }
const nobody: ExpressionSpecification = ['==', ['get', 'id'], '']

const TRACK_LAYERS: LayerSpecification[] = [{
  id: 'airplanes-track-casing', type: 'line', source: 'airplanes-track',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': '#000000', 'line-width': 5, 'line-opacity': 0.6 },
}, {
  id: 'airplanes-track', type: 'line', source: 'airplanes-track',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': ['get', 'color'], 'line-width': 3 },
}]
const bySize = (large: number, medium: number, other: number): ExpressionSpecification =>
  ['match', ['get', 'size'], 'large_airport', large, 'medium_airport', medium, other]
const colourBySize: ExpressionSpecification = [
  'match', ['get', 'size'],
  'large_airport', AIRPORT_COLOURS.large_airport,
  'medium_airport', AIRPORT_COLOURS.medium_airport,
  'small_airport', AIRPORT_COLOURS.small_airport,
  'heliport', AIRPORT_COLOURS.heliport,
  'seaplane_base', AIRPORT_COLOURS.seaplane_base,
  OTHER_AIRPORT_COLOUR,
]
const AIRPORT_LAYERS: LayerSpecification[] = [{
  id: 'airplanes-airports', type: 'circle', source: 'airplanes-airports',
  paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, bySize(4, 3, 2), 8, bySize(7, 5.5, 4), 12, bySize(9, 7.5, 6)],
    'circle-color': colourBySize, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5,
  },
}, {
  id: AIRPORT_LABEL_LAYER, type: 'symbol', source: 'airplanes-airports', filter: nobody,
  layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-allow-overlap': true, 'text-ignore-placement': true },
  paint: LABEL_PAINT,
}]
const AIRCRAFT_LAYERS: LayerSpecification[] = [{
  id: PLANE_HIGHLIGHT_LAYER, type: 'circle', source: 'airplanes-aircraft', filter: nobody,
  paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 12, 6, 16, 10, 20],
    'circle-color': 'rgba(0, 0, 0, 0)',
    'circle-stroke-color': BRAND,
    'circle-stroke-width': 3,
    'circle-stroke-opacity-transition': { duration: HIGHLIGHT_FADE_MS, delay: 0 },
  },
}, {
  id: 'airplanes-aircraft', type: 'symbol', source: 'airplanes-aircraft',
  layout: {
    'icon-image': ['get', 'icon'],
    'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.6, 6, 0.85, 10, 1.1],
    'icon-rotate': ['get', 'track'],
    'icon-rotation-alignment': 'map',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  },
}, {
  id: PLANE_LABEL_LAYER, type: 'symbol', source: 'airplanes-aircraft', filter: nobody,
  layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1.4], 'text-anchor': 'top', 'text-allow-overlap': true, 'text-ignore-placement': true },
  paint: LABEL_PAINT,
}]
const CLICKABLE_LAYERS = ['airplanes-aircraft', 'airplanes-airports']

function useOnlyFeature(map: MapLibreMap | null, layer: string, id: string) {
  React.useEffect(() => {
    if (map?.getLayer(layer)) map.setFilter(layer, ['==', ['get', 'id'], id])
  }, [map, layer, id])
}

/** Shows a layer's label for the hovered feature only. */
function useHoverLabel(map: MapLibreMap | null, labelLayer: string) {
  const [hovered, setHovered] = React.useState('')
  useOnlyFeature(map, labelLayer, hovered)
  return React.useCallback((feature: MapGeoJSONFeature | null) => setHovered(String(feature?.properties.id ?? '')), [])
}

/** Rings the plane found by code search, then fades the ring out and forgets it. */
function useSearchHighlight(map: MapLibreMap | null) {
  const [highlighted, setHighlighted] = useHighlightedAircraft()
  useOnlyFeature(map, PLANE_HIGHLIGHT_LAYER, highlighted ?? '')

  React.useEffect(() => {
    if (!map?.getLayer(PLANE_HIGHLIGHT_LAYER) || !highlighted) return
    map.setPaintProperty(PLANE_HIGHLIGHT_LAYER, 'circle-stroke-opacity', 1)
    const fade = setTimeout(() => map.setPaintProperty(PLANE_HIGHLIGHT_LAYER, 'circle-stroke-opacity', 0), HIGHLIGHT_MS - HIGHLIGHT_FADE_MS)
    const forget = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS)
    return () => {
      clearTimeout(fade)
      clearTimeout(forget)
    }
  }, [map, highlighted, setHighlighted])
}

function useCloseOnEmptyClick(map: MapLibreMap | null, close: () => void) {
  const closeRef = React.useRef(close)
  closeRef.current = close
  React.useEffect(() => {
    if (!map) return
    const onClick = (event: MapMouseEvent) => {
      const layers = CLICKABLE_LAYERS.filter(id => map.getLayer(id))
      if (!map.queryRenderedFeatures(event.point, { layers }).length) closeRef.current()
    }
    map.on('click', onClick)
    return () => { map.off('click', onClick) }
  }, [map])
}

function useLiveAircraftFeed(visible: boolean) {
  const [feed] = useFeedStatus()
  const [filters] = useFilters()
  const live = useLiveAircraft(feed.aircraft, visible)
  return React.useMemo(() => live.filter(aircraft => isShown(aircraft, filters)), [live, filters])
}

function useAirportSets(aircraftOn: boolean): AirportSet[] {
  const [layers] = useAirportLayers()
  const [filters] = useFilters()
  const country = useCountryCode(aircraftOn && layers.country ? filters.country : null)
  return React.useMemo(() => [
    ...(layers.world ? [{ country: null, type: 'large_airport' } as const] : []),
    ...(country ? layers.countryTypes.map(type => ({ country, type })) : []),
  ], [layers.world, layers.countryTypes, country])
}

function useApiAirports(aircraftOn: boolean): ApiAirport[] {
  useApiAirportLoading(useAirportSets(aircraftOn))
  const [status] = useApiAirportStatus()
  const [searched] = useSearchedAirport()
  return React.useMemo(() => mergeAirports([searched ? [searched] : [], status.airports]), [searched, status.airports])
}

export function AirplanesLayer({ map }: MapToolProps) {
  const { visible: aircraftOn } = usePluginDataset(LIVE_AIRCRAFT)
  useAircraftPolling(aircraftOn)

  const [overlays] = useOverlays()
  const [openAircraftId, setOpenAircraftId] = useOpenAircraft()
  const [openAirportId, setOpenAirportId] = useOpenAirport()
  const icons = React.useMemo(planeIcons, [])
  const shown = useLiveAircraftFeed(aircraftOn)
  const openAircraft = shown.find(aircraft => aircraft.id === openAircraftId)
  const airports = useApiAirports(aircraftOn)
  const openApiAirport = openAirportId ? airports.find(airport => apiAirportId(airport) === openAirportId) : undefined
  const openAirport = openApiAirport && apiAirportDetails(openApiAirport)
  const track = useFlightTrack(overlays.tracks && openAircraft ? openAircraft.id : null)

  const planes = React.useMemo(() => aircraftFeatures(shown), [shown])
  const trackLine = React.useMemo(
    () => (overlays.tracks && openAircraft ? trackFeatures(track.waypoints, openAircraft) : EMPTY),
    [overlays.tracks, openAircraft, track.waypoints],
  )
  const hoverPlane = useHoverLabel(map, PLANE_LABEL_LAYER)
  const hoverAirport = useHoverLabel(map, AIRPORT_LABEL_LAYER)
  const airportLayer = React.useMemo(() => apiAirportFeatures(airports), [airports])
  const openPlane = React.useCallback((feature: MapGeoJSONFeature) => {
    setOpenAirportId(null)
    setOpenAircraftId(String(feature.properties.id))
  }, [setOpenAircraftId, setOpenAirportId])
  const openAirportFeature = React.useCallback((feature: MapGeoJSONFeature) => {
    setOpenAircraftId(null)
    setOpenAirportId(String(feature.properties.id))
  }, [setOpenAircraftId, setOpenAirportId])

  useGeoJsonLayer(map, { sourceId: 'airplanes-track', layers: TRACK_LAYERS, data: trackLine })
  useGeoJsonLayer(map, { sourceId: 'airplanes-airports', layers: AIRPORT_LAYERS, data: airportLayer, onHover: hoverAirport, onClick: openAirportFeature })
  useGeoJsonLayer(map, { sourceId: 'airplanes-aircraft', layers: AIRCRAFT_LAYERS, data: planes, images: icons, onHover: hoverPlane, onClick: openPlane })
  useSearchHighlight(map)
  useCloseOnEmptyClick(map, () => {
    setOpenAircraftId(null)
    setOpenAirportId(null)
  })

  if (!map) return null
  return (
    <>
      {openAircraft && <AircraftPopup map={map} aircraft={openAircraft} showTracks={overlays.tracks} track={track} onClose={() => setOpenAircraftId(null)} />}
      {openAirport && <AirportPopup map={map} airport={openAirport} aircraft={aircraftOn ? shown : null} onClose={() => setOpenAirportId(null)} />}
    </>
  )
}
