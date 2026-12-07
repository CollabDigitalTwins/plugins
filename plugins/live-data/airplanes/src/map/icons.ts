// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { ALTITUDE_BANDS } from '../aircraft/altitude'

export const planeIconId = (band: number) => `airplanes-band-${band}`

// A nose-up plane silhouette on a 24px grid.
export const PLANE_PATH = 'M12 2c.8 0 1.5.9 1.5 2v5.5l7.5 4.5v2l-7.5-2.3V18l2 1.5V21L12 20l-3.5 1v-1.5l2-1.5v-4.3L3 16v-2l7.5-4.5V4c0-1.1.7-2 1.5-2z'

const ICON_PX = 64

function planeIcon(color: string): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = ICON_PX
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable')

  context.scale(ICON_PX / 24, ICON_PX / 24)
  const path = new Path2D(PLANE_PATH)
  context.lineJoin = 'round'
  context.lineWidth = 1.4
  context.strokeStyle = '#000000'
  context.stroke(path)
  context.fillStyle = color
  context.fill(path)
  return context.getImageData(0, 0, ICON_PX, ICON_PX)
}

/** One plane icon per altitude band, keyed by `planeIconId`. */
export function planeIcons(): Map<string, ImageData> {
  return new Map(ALTITUDE_BANDS.map((band, i) => [planeIconId(i), planeIcon(band.color)]))
}
