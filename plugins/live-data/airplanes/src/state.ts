// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { usePluginState } from '@collabdt/core/plugins-sdk/state'

import { NO_FILTERS, type Filters } from './aircraft/filters'

import type { Aircraft } from './aircraft/states'
import type { AirportType, ApiAirport } from './airportsapi/airports'
import type { AirportsApiErrorKind } from './airportsapi/client'
import type { FeedErrorKind } from './opensky/feeds'
import type { Credentials } from './opensky/token'

export interface Overlays { tracks: boolean }

export interface AirportLayers { world: boolean; country: boolean; countryTypes: readonly AirportType[] }

export interface ApiAirportStatus { airports: ApiAirport[]; loading: boolean; error: AirportsApiErrorKind | null }

export interface FeedStatus { aircraft: Aircraft[]; updatedAt: number | null; error: FeedErrorKind | null }

const CREDENTIALS_STORAGE = 'airplanes:opensky-client'
const EMPTY_FEED: FeedStatus = { aircraft: [], updatedAt: null, error: null }
const NO_OVERLAYS: Overlays = { tracks: false }
const NO_AIRPORT_LAYERS: AirportLayers = { world: false, country: false, countryTypes: ['large_airport'] }
const NO_API_AIRPORTS: ApiAirportStatus = { airports: [], loading: false, error: null }

export const useFeedStatus = () => usePluginState<FeedStatus>('feed', EMPTY_FEED)
export const useFilters = () => usePluginState<Filters>('filters', NO_FILTERS)
export const useOverlays = () => usePluginState<Overlays>('overlays', NO_OVERLAYS)
export const useOpenAircraft = () => usePluginState<string | null>('open-aircraft', null)
export const useHighlightedAircraft = () => usePluginState<string | null>('highlighted-aircraft', null)
export const useOpenAirport = () => usePluginState<string | null>('open-airport', null)
export const useAirportLayers = () => usePluginState<AirportLayers>('airport-layers', NO_AIRPORT_LAYERS)
export const useApiAirportStatus = () => usePluginState<ApiAirportStatus>('api-airports', NO_API_AIRPORTS)
export const useSearchedAirport = () => usePluginState<ApiAirport | null>('searched-airport', null)

function readStoredCredentials(): Credentials | null {
  try {
    const stored = JSON.parse(localStorage.getItem(CREDENTIALS_STORAGE) ?? 'null') as Partial<Credentials> | null
    return stored?.clientId && stored.clientSecret ? { clientId: stored.clientId, clientSecret: stored.clientSecret } : null
  } catch { return null }
}

function storeCredentials(credentials: Credentials | null): void {
  try {
    if (credentials) localStorage.setItem(CREDENTIALS_STORAGE, JSON.stringify(credentials))
    else localStorage.removeItem(CREDENTIALS_STORAGE)
  } catch { /* storage blocked: the client lasts for this session */ }
}

/** The user's own OpenSky API client, kept in this browser only; null reads OpenSky anonymously. */
export function useCredentials(): [Credentials | null, (next: Credentials | null) => void] {
  const [credentials, setCredentials] = usePluginState('credentials', readStoredCredentials())
  const save = (next: Credentials | null) => {
    storeCredentials(next)
    setCredentials(next)
  }
  return [credentials, save]
}
