// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { attachGeoJsonLayers, type MapImage } from './attachGeoJsonLayers'

import type { FeatureCollection } from 'geojson'
import type { GeoJSONSource, LayerSpecification, MapGeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl'

interface GeoJsonLayerOptions {
  sourceId: string
  layers: LayerSpecification[]
  data: FeatureCollection
  images?: ReadonlyMap<string, MapImage> | null
  onClick?: (feature: MapGeoJSONFeature) => void
  onHover?: (feature: MapGeoJSONFeature | null) => void
}

/** One GeoJSON source and its layers, kept on the map across basemap switches; `images: null` waits for icons. */
export function useGeoJsonLayer(map: MapLibreMap | null, { sourceId, layers, data, images, onClick, onHover }: GeoJsonLayerOptions): void {
  const dataRef = React.useRef(data)
  dataRef.current = data
  const onClickRef = React.useRef(onClick)
  onClickRef.current = onClick
  const onHoverRef = React.useRef(onHover)
  onHoverRef.current = onHover

  React.useEffect(() => {
    if (!map || images === null) return
    return attachGeoJsonLayers(map, {
      sourceId,
      layers,
      images,
      getData: () => dataRef.current,
      onClick: feature => onClickRef.current?.(feature),
      onHover: feature => onHoverRef.current?.(feature),
    })
  }, [map, sourceId, layers, images])

  React.useEffect(() => {
    (map?.getSource(sourceId) as GeoJSONSource | undefined)?.setData(data)
  }, [map, sourceId, data])
}
