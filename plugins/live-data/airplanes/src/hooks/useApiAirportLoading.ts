// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { mergeAirports } from '../airportsapi/airports'
import { AirportsApiError, type AirportsApiErrorKind } from '../airportsapi/client'
import { airportLoader, airportSetKey, type AirportSet } from '../airportsapi/loader'
import { useApiAirportStatus } from '../state'

// airportsapi.com allows 150 requests a minute per browser.
export const RATE_LIMIT_WAIT_MS = 60_000

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
  })
}

const errorKind = (error: unknown): AirportsApiErrorKind => (error instanceof AirportsApiError ? error.kind : 'unavailable')

/** Loads `sets` one after another into the api-airports state, waiting out the rate limit rather than giving up. */
export function useApiAirportLoading(sets: readonly AirportSet[]): void {
  const [, setStatus] = useApiAirportStatus()
  const key = sets.map(airportSetKey).join('|')
  const setsRef = React.useRef(sets)
  setsRef.current = sets

  React.useEffect(() => {
    const wanted = setsRef.current
    const controller = new AbortController()
    const { signal } = controller
    const publish = (loading: boolean, error: AirportsApiErrorKind | null) =>
      setStatus({ airports: mergeAirports(wanted.map(airportLoader.loaded)), loading, error })

    const loadSet = async (set: AirportSet): Promise<AirportsApiErrorKind | null> => {
      for (;;) {
        try {
          await airportLoader.load(set, signal, () => publish(true, null))
          return null
        } catch (error) {
          if (signal.aborted) return null
          const kind = errorKind(error)
          if (kind !== 'rate-limited') return kind
          publish(true, kind)
          await pause(RATE_LIMIT_WAIT_MS, signal)
          if (signal.aborted) return null
        }
      }
    }

    const run = async () => {
      let failure: AirportsApiErrorKind | null = null
      for (const set of wanted) {
        if (signal.aborted) return
        failure = (await loadSet(set)) ?? failure
      }
      if (!signal.aborted) publish(false, failure)
    }

    publish(wanted.length > 0, null)
    void run()
    return () => controller.abort()
  }, [key, setStatus])
}
