// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import * as React from 'react'

import { fetchCountries } from '../airportsapi/client'
import { countryCodeFor, countryCodeIndex } from '../airportsapi/countries'

let countryIndex: ReadonlyMap<string, string> | null = null
let countryRequest: Promise<ReadonlyMap<string, string>> | null = null

function loadCountryIndex(): Promise<ReadonlyMap<string, string>> {
  countryRequest ??= fetchCountries(new AbortController().signal).then(
    countries => (countryIndex = countryCodeIndex(countries)),
    (error: unknown) => {
      countryRequest = null
      throw error
    },
  )
  return countryRequest
}

/** The airportsapi.com ISO code for an OpenSky country name; null until known or when none matches. */
export function useCountryCode(name: string | null): string | null {
  const [index, setIndex] = React.useState(countryIndex)

  React.useEffect(() => {
    if (!name || index) return
    let current = true
    loadCountryIndex().then(found => { if (current) setIndex(found) }, () => {})
    return () => { current = false }
  }, [name, index])

  return name && index ? countryCodeFor(index, name) : null
}
