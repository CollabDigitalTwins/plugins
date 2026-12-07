// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { parseStates } from '../aircraft/states'
import { FeedError, fetchFeed, type FeedErrorKind } from '../opensky/feeds'
import { startPolling } from '../opensky/polling'
import { openSkyToken } from '../opensky/token'
import { useCredentials, useFeedStatus } from '../state'

// Anonymous callers share about 100 world snapshots a day per server; an own client gets ten times that.
export const ANONYMOUS_POLL_MS = 60_000
export const SIGNED_IN_POLL_MS = 15_000

/** Polls OpenSky while `active`; keeps the last positions on failure and stops on rejected credentials. */
export function useAircraftPolling(active: boolean): void {
  const [credentials] = useCredentials()
  const [, setFeed] = useFeedStatus()

  React.useEffect(() => {
    if (!active) return
    const controller = new AbortController()

    const poll = async (): Promise<FeedErrorKind | null> => {
      try {
        const token = credentials ? await openSkyToken(credentials) : null
        const { aircraft } = parseStates(await fetchFeed('states', token, controller.signal))
        setFeed({ aircraft, updatedAt: Date.now(), error: null })
        return null
      } catch (error) {
        const kind = error instanceof FeedError ? error.kind : 'unavailable'
        if (!controller.signal.aborted) setFeed(previous => ({ ...previous, error: kind }))
        return kind
      }
    }

    const stop = startPolling(credentials ? SIGNED_IN_POLL_MS : ANONYMOUS_POLL_MS, poll)
    return () => {
      controller.abort()
      stop()
    }
  }, [active, credentials, setFeed])
}
