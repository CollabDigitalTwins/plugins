'use client'

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { Button, Input, Separator } from '@collabdt/core/plugins-sdk/components'
import { usePluginDataset } from '@collabdt/core/plugins-sdk/data'
import { ALTITUDE_BANDS } from '../aircraft/altitude'
import { NO_FILTERS, countByCountry, isShown } from '../aircraft/filters'
import { findAircraft } from '../aircraft/search'
import { AIRPORT_TYPES, apiAirportId, typeLabel, type AirportType } from '../airportsapi/airports'
import { lookupAirport } from '../airportsapi/client'
import { AIRPORT_COLOURS, BRAND, BRAND_FILL } from '../brand'
import { LIVE_AIRCRAFT, LIVE_AIRCRAFT_DATASET } from '../dataset'
import { ANONYMOUS_POLL_MS, SIGNED_IN_POLL_MS } from '../hooks/useAircraftPolling'
import { RATE_LIMIT_WAIT_MS } from '../hooks/useApiAirportLoading'
import { useCountryCode } from '../hooks/useCountryCode'
import {
  useAirportLayers, useApiAirportStatus, useCredentials, useFeedStatus, useFilters, useHighlightedAircraft, useOpenAircraft, useOpenAirport, useOverlays, useSearchedAirport,
  type FeedStatus, type Overlays,
} from '../state'

import type { FeedErrorKind } from '../opensky/feeds'
import type { MapToolProps, ToolbarToolProps } from '@collabdt/plugin-kit/types/map'

const FEED_ERRORS: Record<FeedErrorKind, string> = {
  rejected: 'OpenSky rejected your API client. Check the client id and secret.',
  'rate-limited': 'OpenSky’s request limit is reached; retrying less often. Your own API client raises it.',
  'not-found': 'OpenSky returned no data; retrying.',
  unavailable: 'OpenSky is unavailable; showing last known positions.',
}

function Switch({ on, onToggle, children }: { on: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="flex w-full items-center justify-between gap-2 py-0.5 text-xs" onClick={onToggle}>
      <span className="flex items-center gap-2">{children}</span>
      <span className="relative inline-block h-4 w-7 shrink-0 rounded-full transition-colors" style={{ backgroundColor: on ? BRAND : '#c4c4c4' }}>
        <span className="absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all" style={{ left: on ? 14 : 2 }} />
      </span>
    </button>
  )
}

/** The host closes a stay-active panel on Escape and offers plugins no close call, so this sends one. */
function ClosePanelButton() {
  return (
    <button
      type="button"
      aria-label="Close"
      className="-mt-0.5 px-1 text-base leading-none text-muted-foreground hover:text-foreground"
      onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))}
    >
      ×
    </button>
  )
}

function CountryPicker() {
  const [feed] = useFeedStatus()
  const [filters, setFilters] = useFilters()
  const countries = React.useMemo(() => countByCountry(feed.aircraft), [feed.aircraft])
  const { country } = filters
  const options = country && !countries.some(([name]) => name === country) ? [...countries, [country, 0] as [string, number]] : countries

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="airplanes-country" className="text-xs font-medium">Country of registration</label>
      <select
        id="airplanes-country"
        className="h-8 rounded-md border bg-background px-2 text-xs"
        value={country ?? ''}
        onChange={event => setFilters(previous => ({ ...previous, country: event.target.value || null }))}
      >
        <option value="">All countries ({feed.aircraft.length.toLocaleString()})</option>
        {options.map(([name, count]) => <option key={name} value={name}>{`${name} (${count.toLocaleString()})`}</option>)}
      </select>
    </div>
  )
}

function AltitudeSwitches() {
  const [filters, setFilters] = useFilters()
  const toggle = (band: number) => setFilters(previous => ({
    ...previous,
    hiddenBands: previous.hiddenBands.includes(band) ? previous.hiddenBands.filter(hidden => hidden !== band) : [...previous.hiddenBands, band],
  }))

  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs font-medium">Altitude</p>
      {ALTITUDE_BANDS.map((band, i) => (
        <Switch key={band.label} on={!filters.hiddenBands.includes(i)} onToggle={() => toggle(i)}>
          <span className="inline-block h-3 w-3 rounded-sm border border-black" style={{ backgroundColor: band.color }} />
          {band.label}
        </Switch>
      ))}
    </div>
  )
}

function AirportDot({ colour }: { colour: string }) {
  return <span className="inline-block h-3 w-3 rounded-full border-2 border-white" style={{ backgroundColor: colour, boxShadow: `0 0 0 1px ${colour}` }} />
}

function CountryAirports() {
  const [filters] = useFilters()
  const code = useCountryCode(filters.country)
  const [layers, setLayers] = useAirportLayers()
  if (!filters.country || !code) return null

  const toggleType = (type: AirportType) => setLayers(previous => ({
    ...previous,
    countryTypes: previous.countryTypes.includes(type) ? previous.countryTypes.filter(shown => shown !== type) : [...previous.countryTypes, type],
  }))

  return (
    <div className="flex flex-col gap-0.5">
      <Switch on={layers.country} onToggle={() => setLayers(previous => ({ ...previous, country: !previous.country }))}>
        {filters.country} airports
      </Switch>
      {layers.country && AIRPORT_TYPES.map(type => (
        <Switch key={type} on={layers.countryTypes.includes(type)} onToggle={() => toggleType(type)}>
          <span className="pl-3"><AirportDot colour={AIRPORT_COLOURS[type]} /></span>
          {typeLabel(type)}s
          {type !== 'large_airport' && <span className="text-muted-foreground">may take a while</span>}
        </Switch>
      ))}
    </div>
  )
}

function ApiAirportState() {
  const [status] = useApiAirportStatus()
  const [layers] = useAirportLayers()
  if (!layers.world && !layers.country) return null

  const count = status.airports.length.toLocaleString()
  const message = status.error === 'rate-limited'
    ? `airportsapi.com request limit reached; ${count} loaded, continuing in ${RATE_LIMIT_WAIT_MS / 1000} s.`
    : status.error === 'unavailable'
      ? `airportsapi.com is unavailable; showing ${count} loaded. Switch off and on to retry.`
      : status.loading ? `Loading airports… ${count} so far` : `${count} airports from airportsapi.com`

  return <p className={`text-xs ${status.error === 'unavailable' ? 'text-destructive' : 'text-muted-foreground'}`}>{message}</p>
}

type SearchState = 'idle' | 'searching' | 'not-found' | 'unavailable'

const SEARCH_MESSAGES: Partial<Record<SearchState, string>> = {
  searching: 'Searching…',
  'not-found': 'No airport has that code.',
  unavailable: 'airportsapi.com is unavailable; try again shortly.',
}
const AIRPORT_CODE = /^[A-Za-z0-9-]{2,12}$/

function AirportSearch({ map }: MapToolProps) {
  const [code, setCode] = React.useState('')
  const [state, setState] = React.useState<SearchState>('idle')
  const [searched, setSearched] = useSearchedAirport()
  const [, setOpenAirport] = useOpenAirport()
  const [, setOpenAircraft] = useOpenAircraft()
  const ready = AIRPORT_CODE.test(code.trim()) && state !== 'searching'

  const find = async () => {
    setState('searching')
    try {
      const airport = await lookupAirport(code, new AbortController().signal)
      if (!airport) {
        setState('not-found')
        return
      }
      setSearched(airport)
      setOpenAircraft(null)
      setOpenAirport(apiAirportId(airport))
      map?.flyTo({ center: [airport.lon, airport.lat], zoom: 11 })
      setState('idle')
    } catch {
      setState('unavailable')
    }
  }

  return (
    <CodeSearch
      id="airplanes-airport-code"
      label="Find an airport by code"
      placeholder="IATA or ICAO, e.g. YOW"
      code={code}
      onCodeChange={next => { setCode(next); setState('idle') }}
      canSubmit={ready}
      onSubmit={() => void find()}
      message={SEARCH_MESSAGES[state] ?? null}
      isError={state !== 'searching'}
    >
      {searched && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="truncate">Pinned: {searched.name}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSearched(null)}>Clear</Button>
        </div>
      )}
    </CodeSearch>
  )
}

function AircraftSearch({ map }: MapToolProps) {
  const [feed] = useFeedStatus()
  const [filters] = useFilters()
  const [, setOpenAircraft] = useOpenAircraft()
  const [, setOpenAirport] = useOpenAirport()
  const [, setHighlighted] = useHighlightedAircraft()
  const [code, setCode] = React.useState('')
  const [message, setMessage] = React.useState<string | null>(null)

  const find = () => {
    const plane = findAircraft(feed.aircraft, code)
    if (!plane) {
      setMessage('No plane in the live feed has that callsign or address.')
    } else if (!isShown(plane, filters)) {
      setMessage('That plane is hidden by your country or altitude filters.')
    } else {
      setMessage(null)
      setOpenAirport(null)
      setOpenAircraft(plane.id)
      setHighlighted(plane.id)
      map?.flyTo({ center: [plane.lon, plane.lat], zoom: 8 })
    }
  }

  return (
    <CodeSearch
      id="airplanes-aircraft-code"
      label="Find a plane by code"
      placeholder="Callsign or ICAO24, e.g. ACA123"
      code={code}
      onCodeChange={next => { setCode(next); setMessage(null) }}
      canSubmit={code.trim().length > 0}
      onSubmit={find}
      message={message}
      isError
    />
  )
}

interface CodeSearchProps {
  id: string
  label: string
  placeholder: string
  code: string
  onCodeChange: (code: string) => void
  canSubmit: boolean
  onSubmit: () => void
  message: string | null
  isError: boolean
  children?: React.ReactNode
}

function CodeSearch({ id, label, placeholder, code, onCodeChange, canSubmit, onSubmit, message, isError, children }: CodeSearchProps) {
  return (
    <form className="flex flex-col gap-1" onSubmit={event => { event.preventDefault(); if (canSubmit) onSubmit() }}>
      <label htmlFor={id} className="text-xs font-medium">{label}</label>
      <div className="flex gap-1">
        <Input id={id} placeholder={placeholder} autoComplete="off" value={code} onChange={event => onCodeChange(event.target.value)} />
        <Button type="submit" size="sm" style={BRAND_FILL} disabled={!canSubmit}>Find</Button>
      </div>
      {message && <p className={`text-xs ${isError ? 'text-destructive' : 'text-muted-foreground'}`}>{message}</p>}
      {children}
    </form>
  )
}

function WorldAirportsSwitch() {
  const [layers, setLayers] = useAirportLayers()
  return (
    <Switch on={layers.world} onToggle={() => setLayers(previous => ({ ...previous, world: !previous.world }))}>
      <AirportDot colour={AIRPORT_COLOURS.large_airport} />
      Large airports worldwide
    </Switch>
  )
}

function OverlaySwitch({ overlay, children }: { overlay: keyof Overlays; children: React.ReactNode }) {
  const [overlays, setOverlays] = useOverlays()
  return <Switch on={overlays[overlay]} onToggle={() => setOverlays(previous => ({ ...previous, [overlay]: !previous[overlay] }))}>{children}</Switch>
}

/** The dataset's own tick in the Datasets menu, so the two always agree; older platforms only get the hint. */
function AircraftSwitch() {
  const aircraft = usePluginDataset(LIVE_AIRCRAFT)
  const toggle = () => (aircraft.visible ? aircraft.remove() : aircraft.apply())
  const canToggle = typeof aircraft.apply === 'function'

  return (
    <div className="flex flex-col gap-1">
      {canToggle && <Switch on={aircraft.visible} onToggle={toggle}><span className="font-medium">Live aircraft</span></Switch>}
      {!aircraft.visible && (
        <p className="text-xs text-muted-foreground">{canToggle ? 'Or tick' : 'Add'} “{LIVE_AIRCRAFT_DATASET.name}” under Datasets → Live Data.</p>
      )}
    </div>
  )
}

function feedSummary(feed: FeedStatus, signedIn: boolean): string {
  if (!feed.updatedAt) return 'Loading aircraft…'
  const time = new Date(feed.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
  return `Updated ${time} · every ${(signedIn ? SIGNED_IN_POLL_MS : ANONYMOUS_POLL_MS) / 1000} s, moving each second between updates`
}

function CredentialsForm({ onSave }: { onSave: (clientId: string, clientSecret: string) => void }) {
  const [clientId, setClientId] = React.useState('')
  const [clientSecret, setClientSecret] = React.useState('')
  const ready = clientId.trim() && clientSecret.trim()

  return (
    <form className="mt-1 flex flex-col gap-1" onSubmit={event => { event.preventDefault(); if (ready) onSave(clientId.trim(), clientSecret.trim()) }}>
      <p className="text-muted-foreground">
        Anonymous access is shared by everyone on this server and refreshes every {ANONYMOUS_POLL_MS / 1000} s. Your own API client, from your account page on opensky-network.org, refreshes every {SIGNED_IN_POLL_MS / 1000} s. Stored only in this browser.
      </p>
      <Input aria-label="OpenSky client id" placeholder="Client id" autoComplete="off" value={clientId} onChange={event => setClientId(event.target.value)} />
      <Input aria-label="OpenSky client secret" placeholder="Client secret" type="password" autoComplete="off" value={clientSecret} onChange={event => setClientSecret(event.target.value)} />
      <Button type="submit" size="sm" style={BRAND_FILL} disabled={!ready}>Save</Button>
    </form>
  )
}

function OpenSkyAccount() {
  const [credentials, setCredentials] = useCredentials()
  if (credentials) {
    return (
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="truncate">OpenSky client {credentials.clientId}</span>
        <Button variant="ghost" size="sm" onClick={() => setCredentials(null)}>Remove</Button>
      </div>
    )
  }
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted-foreground">Faster updates with your OpenSky account</summary>
      <CredentialsForm onSave={(clientId, clientSecret) => setCredentials({ clientId, clientSecret })} />
    </details>
  )
}

function FeedState() {
  const [feed] = useFeedStatus()
  const [credentials] = useCredentials()
  return (
    <div className="text-xs">
      {feed.error && <p className="text-destructive">{FEED_ERRORS[feed.error]}</p>}
      <p className="text-muted-foreground">{feedSummary(feed, credentials !== null)}</p>
      <p className="text-muted-foreground">Source: OpenSky Network (ADS-B)</p>
    </div>
  )
}

export function AirplanesTool({ map }: ToolbarToolProps & MapToolProps) {
  const aircraft = usePluginDataset(LIVE_AIRCRAFT)
  const [, setFilters] = useFilters()

  return (
    <div className="flex w-72 flex-col gap-3 p-1">
      <div className="flex items-start justify-between gap-1">
        <p className="text-sm font-medium">Airplanes</p>
        <ClosePanelButton />
      </div>
      <AircraftSwitch />
      {aircraft.visible && (
        <>
          <CountryPicker />
          <CountryAirports />
          <AltitudeSwitches />
          <AircraftSearch map={map} />
        </>
      )}
      <Separator />
      <div className="flex flex-col gap-0.5">
        <OverlaySwitch overlay="tracks">Flight track of the selected plane</OverlaySwitch>
        <WorldAirportsSwitch />
        <ApiAirportState />
      </div>
      <AirportSearch map={map} />
      <Separator />
      {aircraft.visible && <FeedState />}
      <OpenSkyAccount />
      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={() => setFilters(NO_FILTERS)}>Reset filters</Button>
      </div>
    </div>
  )
}
