// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { FeatureCollection } from 'geojson'
import type { LayerSpecification, MapGeoJSONFeature, Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl'

export type MapImage = HTMLImageElement | ImageData

export interface GeoJsonLayerSetup {
  sourceId: string
  layers: LayerSpecification[]
  getData: () => FeatureCollection
  images?: ReadonlyMap<string, MapImage>
  onClick?: (feature: MapGeoJSONFeature) => void
  onHover?: (feature: MapGeoJSONFeature | null) => void
}

/** Adds a GeoJSON source and its layers, re-adding them after every style change; returns the cleanup. */
export function attachGeoJsonLayers(map: MapLibreMap, { sourceId, layers, getData, images, onClick, onHover }: GeoJsonLayerSetup): () => void {
  const layerIds = layers.map(layer => layer.id)

  const add = () => {
    images?.forEach((image, id) => { if (!map.hasImage(id)) map.addImage(id, image, { pixelRatio: 2 }) })
    if (!map.getSource(sourceId)) map.addSource(sourceId, { type: 'geojson', data: getData() })
    for (const layer of layers) if (!map.getLayer(layer.id)) map.addLayer(layer)
  }
  // Not gated on isStyleLoaded(): it stays false while tiles load, and styledata may not fire again.
  const ensure = () => {
    try { add() } catch { /* style still loading; the next styledata retries */ }
  }
  const click = (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0]
    if (feature) onClick?.(feature)
  }
  const hover = (event: MapLayerMouseEvent) => onHover?.(event.features?.[0] ?? null)
  const pointer = () => { map.getCanvas().style.cursor = 'pointer' }
  const clearPointer = () => {
    map.getCanvas().style.cursor = ''
    onHover?.(null)
  }

  ensure()
  map.on('styledata', ensure)
  for (const id of layerIds) {
    map.on('click', id, click)
    map.on('mousemove', id, hover)
    map.on('mouseenter', id, pointer)
    map.on('mouseleave', id, clearPointer)
  }

  return () => {
    map.off('styledata', ensure)
    for (const id of layerIds) {
      map.off('click', id, click)
      map.off('mousemove', id, hover)
      map.off('mouseenter', id, pointer)
      map.off('mouseleave', id, clearPointer)
      if (map.getLayer(id)) map.removeLayer(id)
    }
    if (map.getSource(sourceId)) map.removeSource(sourceId)
    clearPointer()
  }
}
