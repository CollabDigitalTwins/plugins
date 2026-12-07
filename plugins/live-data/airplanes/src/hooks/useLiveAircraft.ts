// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { offsetsFrom, positionsAt } from '../aircraft/motion'

import type { Aircraft } from '../aircraft/states'

export const TICK_MS = 1000
const EASE_MS = 3000

/** Moves every aircraft once a second along its reported track, easing onto each new snapshot. */
export function useLiveAircraft(snapshot: Aircraft[], active: boolean): Aircraft[] {
  const [frame, setFrame] = React.useState<Aircraft[]>([])
  const drawn = React.useRef<Aircraft[]>([])

  React.useEffect(() => {
    if (!active) {
      drawn.current = []
      setFrame([])
      return
    }
    const startedAt = Date.now()
    const offsets = offsetsFrom(drawn.current, snapshot, startedAt / 1000)

    const tick = () => {
      const now = Date.now()
      const next = positionsAt(snapshot, now / 1000, offsets, Math.max(0, 1 - (now - startedAt) / EASE_MS))
      drawn.current = next
      setFrame(next)
    }

    tick()
    const timer = window.setInterval(tick, TICK_MS)
    return () => window.clearInterval(timer)
  }, [snapshot, active])

  return frame
}
