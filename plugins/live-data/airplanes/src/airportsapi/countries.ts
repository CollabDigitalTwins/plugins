// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

export interface Country { code: string; name: string }

const UNASSIGNED = 'ZZ'

// OpenSky names countries after the ICAO address allocation, which airportsapi.com spells differently.
const OPENSKY_NAMES: Readonly<Record<string, string>> = {
  'Bolivia (Plurinational State of)': 'BO',
  'Brunei Darussalam': 'BN',
  'Cabo Verde': 'CV',
  Congo: 'CG',
  Czechia: 'CZ',
  'Democratic People\'s Republic of Korea': 'KP',
  'Iran, Islamic Republic of': 'IR',
  'Iran (Islamic Republic of)': 'IR',
  'Kingdom of the Netherlands': 'NL',
  'Lao People\'s Democratic Republic': 'LA',
  'Libyan Arab Jamahiriya': 'LY',
  'Micronesia, Federated States of': 'FM',
  'Republic of Korea': 'KR',
  'Republic of Moldova': 'MD',
  'Russian Federation': 'RU',
  Swaziland: 'SZ',
  'Syrian Arab Republic': 'SY',
  'The former Yugoslav Republic of Macedonia': 'MK',
  'Türkiye': 'TR',
  'United Republic of Tanzania': 'TZ',
  'Venezuela (Bolivarian Republic of)': 'VE',
  'Viet Nam': 'VN',
}

const normalize = (name: string) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function countryCodeIndex(countries: readonly Country[]): ReadonlyMap<string, string> {
  const index = new Map<string, string>()
  for (const { code, name } of countries) if (code !== UNASSIGNED) index.set(normalize(name), code)
  for (const [name, code] of Object.entries(OPENSKY_NAMES)) index.set(normalize(name), code)
  return index
}

/** The ISO code for an OpenSky country name, or null when it matches none. */
export function countryCodeFor(index: ReadonlyMap<string, string>, name: string): string | null {
  return index.get(normalize(name)) ?? null
}
