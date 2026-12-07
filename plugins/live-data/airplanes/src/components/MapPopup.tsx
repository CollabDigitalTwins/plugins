'use client'

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'
import { createPortal } from 'react-dom'

import { BRAND } from '../brand'

import type { Map as MapLibreMap } from 'maplibre-gl'

interface MapPopupProps {
  map: MapLibreMap
  lon: number
  lat: number
  title: React.ReactNode
  onClose: () => void
  children: React.ReactNode
}

function useFollowMap(map: MapLibreMap) {
  const [, reposition] = React.useState(0)
  React.useEffect(() => {
    const move = () => reposition(tick => tick + 1)
    map.on('move', move)
    return () => { map.off('move', move) }
  }, [map])
}

/** A card anchored to a map coordinate, portalled over the canvas and kept in place as the map moves. */
export function MapPopup({ map, lon, lat, title, onClose, children }: MapPopupProps) {
  useFollowMap(map)
  const { x, y } = map.project([lon, lat])

  return createPortal(
    <div className="absolute z-10 -translate-x-1/2 -translate-y-full pb-4" style={{ left: x, top: y }}>
      <div className="w-64 rounded-md border border-t-4 bg-background px-3 py-2 text-xs shadow-lg" style={{ borderTopColor: BRAND }}>
        <div className="flex items-start justify-between gap-2">
          <div className="font-medium">{title}</div>
          <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Close" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>,
    map.getContainer(),
  )
}

export function PopupRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  )
}
