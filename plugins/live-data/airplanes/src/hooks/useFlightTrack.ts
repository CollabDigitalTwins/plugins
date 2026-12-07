// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { parseTrack, type Waypoint } from '../aircraft/track'
import { FeedError, fetchFeed, type FeedErrorKind } from '../opensky/feeds'
import { startPolling } from '../opensky/polling'
import { openSkyToken } from '../opensky/token'
import { useCredentials } from '../state'

const REFRESH_MS = 60_000

export interface FlightTrack { waypoints: Waypoint[]; loading: boolean; error: FeedErrorKind | null }

const IDLE: FlightTrack = { waypoints: [], loading: false, error: null }

/** The path flown so far by aircraft `icao24`, refreshed every minute; idle while it is null. */
export function useFlightTrack(icao24: string | null): FlightTrack {
  const [credentials] = useCredentials()
  const [track, setTrack] = React.useState<FlightTrack>(IDLE)

  React.useEffect(() => {
    if (!icao24) {
      setTrack(IDLE)
      return
    }
    setTrack({ waypoints: [], loading: true, error: null })
    const controller = new AbortController()

    const poll = async (): Promise<FeedErrorKind | null> => {
      try {
        const token = credentials ? await openSkyToken(credentials) : null
        const waypoints = parseTrack(await fetchFeed('tracks', token, controller.signal, { icao24 }))
        setTrack({ waypoints, loading: false, error: null })
        return null
      } catch (error) {
        const kind = error instanceof FeedError ? error.kind : 'unavailable'
        if (!controller.signal.aborted) setTrack(previous => ({ ...previous, loading: false, error: kind }))
        return kind
      }
    }

    const stop = startPolling(REFRESH_MS, poll)
    return () => {
      controller.abort()
      stop()
    }
  }, [icao24, credentials])

  return track
}
