// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { attachGeoJsonLayers } from './attachGeoJsonLayers'

import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl'

function fakeMap({ styleReady }: { styleReady: boolean }) {
  const handlers = new Map<string, Set<(event?: unknown) => void>>()
  const sources = new Set<string>()
  const layers = new Set<string>()
  let ready = styleReady
  const map = {
    isStyleLoaded: () => false,
    getStyle: () => ({ layers: [] }),
    getSource: (id: string) => (sources.has(id) ? {} : undefined),
    addSource: (id: string) => { if (!ready) throw new Error('Style is not done loading'); sources.add(id) },
    getLayer: (id: string) => (layers.has(id) ? {} : undefined),
    addLayer: (layer: LayerSpecification) => { layers.add(layer.id) },
    removeLayer: (id: string) => { layers.delete(id) },
    removeSource: (id: string) => { sources.delete(id) },
    hasImage: () => false,
    addImage: () => undefined,
    getCanvas: () => ({ style: {} }),
    on: (event: string, ...rest: unknown[]) => {
      const key = rest.length === 2 ? `${event}:${String(rest[0])}` : event
      const handler = rest[rest.length - 1] as (event?: unknown) => void
      if (!handlers.has(key)) handlers.set(key, new Set())
      handlers.get(key)?.add(handler)
    },
    off: (event: string, ...rest: unknown[]) => {
      const key = rest.length === 2 ? `${event}:${String(rest[0])}` : event
      handlers.get(key)?.delete(rest[rest.length - 1] as (event?: unknown) => void)
    },
  }
  const fire = (event: string, payload?: unknown) => handlers.get(event)?.forEach(handler => handler(payload))
  return { map: map as unknown as MapLibreMap, layers, sources, fire, finishStyle: () => { ready = true } }
}

const LAYERS = [{ id: 'test-line', type: 'line', source: 'test' }] as LayerSpecification[]
const data = () => ({ type: 'FeatureCollection' as const, features: [] })

describe('attachGeoJsonLayers', () => {
  it('adds its layers at once while tiles are still loading', () => {
    const fake = fakeMap({ styleReady: true })

    attachGeoJsonLayers(fake.map, { sourceId: 'test', layers: LAYERS, getData: data })

    expect(fake.layers.has('test-line')).toBe(true)
  })

  it('waits for the style when it has not loaded yet, then adds on styledata', () => {
    const fake = fakeMap({ styleReady: false })

    attachGeoJsonLayers(fake.map, { sourceId: 'test', layers: LAYERS, getData: data })
    expect(fake.layers.has('test-line')).toBe(false)

    fake.finishStyle()
    fake.fire('styledata')
    expect(fake.layers.has('test-line')).toBe(true)
  })

  it('removes its layer and source on cleanup', () => {
    const fake = fakeMap({ styleReady: true })

    attachGeoJsonLayers(fake.map, { sourceId: 'test', layers: LAYERS, getData: data })()

    expect(fake.layers.size).toBe(0)
    expect(fake.sources.size).toBe(0)
  })

  it('reports the hovered feature, and null when the pointer leaves', () => {
    const fake = fakeMap({ styleReady: true })
    const hovered: unknown[] = []

    attachGeoJsonLayers(fake.map, { sourceId: 'test', layers: LAYERS, getData: data, onHover: feature => hovered.push(feature?.properties.id ?? null) })
    fake.fire('mousemove:test-line', { features: [{ properties: { id: '2551' } }] })
    fake.fire('mouseleave:test-line')

    expect(hovered).toEqual(['2551', null])
  })
})
