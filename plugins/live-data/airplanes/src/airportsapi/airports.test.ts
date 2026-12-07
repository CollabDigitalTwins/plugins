// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { apiAirportFeatures, apiAirportId, mergeAirports, parseAirport, parseAirportPage, typeLabel, type ApiAirport } from './airports'

const OTTAWA_ROW = {
  id: 'CYOW',
  type: 'airports',
  attributes: {
    name: 'Ottawa Macdonald-Cartier International Airport', code: 'CYOW', type: 'large_airport',
    latitude: 45.322498, longitude: -75.669197, elevation: 374, gps_code: 'CYOW', icao_code: 'CYOW', iata_code: 'YOW', local_code: 'YOW',
  },
}

const OTTAWA: ApiAirport = {
  code: 'CYOW', name: 'Ottawa Macdonald-Cartier International Airport', type: 'large_airport',
  iata: 'YOW', icao: 'CYOW', lon: -75.669197, lat: 45.322498, elevationFt: 374,
}

describe('parseAirport', () => {
  it('reads a JSON:API airport row', () => {
    expect(parseAirport(OTTAWA_ROW)).toEqual(OTTAWA)
  })

  it('keeps an airport without IATA, ICAO or elevation', () => {
    const row = { id: 'CA-0002', attributes: { name: 'Pourvoirie Joncas Airstrip', code: 'CA-0002', type: 'small_airport', latitude: 47.1, longitude: -77.6, elevation: null, icao_code: null, iata_code: null } }
    expect(parseAirport(row)).toMatchObject({ code: 'CA-0002', iata: '', icao: '', elevationFt: null })
  })

  it('drops a row without a position or a code', () => {
    expect(parseAirport({ id: 'X', attributes: { name: 'Nowhere', latitude: null, longitude: 1 } })).toBeNull()
    expect(parseAirport({ attributes: { latitude: 1, longitude: 1 } })).toBeNull()
    expect(parseAirport(null)).toBeNull()
  })
})

describe('parseAirportPage', () => {
  it('reads the rows and the next cursor', () => {
    const next = 'https://airportsapi.com/api/airports?page%5Bcursor%5D=abc'
    expect(parseAirportPage({ data: [OTTAWA_ROW, { id: 'bad' }], links: { next } })).toEqual({ airports: [OTTAWA], next })
  })

  it('treats a missing next link as the last page', () => {
    expect(parseAirportPage({ data: [], links: { next: null } })).toEqual({ airports: [], next: null })
    expect(parseAirportPage('nonsense')).toEqual({ airports: [], next: null })
  })
})

describe('mergeAirports', () => {
  it('keeps one airport per code across lists', () => {
    const montreal = { ...OTTAWA, code: 'CYUL', name: 'Montréal' }
    expect(mergeAirports([[OTTAWA], [OTTAWA, montreal]]).map(airport => airport.code)).toEqual(['CYOW', 'CYUL'])
  })
})

describe('apiAirportFeatures', () => {
  it('draws each airport with its size and a hover label', () => {
    const [feature] = apiAirportFeatures([OTTAWA]).features
    expect(feature.geometry.coordinates).toEqual([OTTAWA.lon, OTTAWA.lat])
    expect(feature.properties).toEqual({ id: apiAirportId(OTTAWA), size: 'large_airport', label: `${OTTAWA.name}\nYOW · CYOW` })
  })

  it('labels an airport without IATA or ICAO by its code', () => {
    const strip = { ...OTTAWA, code: 'CA-0002', name: 'Strip', iata: '', icao: '' }
    expect(apiAirportFeatures([strip]).features[0].properties?.label).toBe('Strip\nCA-0002')
  })
})

describe('typeLabel', () => {
  it('turns an API type into words', () => {
    expect(typeLabel('large_airport')).toBe('Large airport')
    expect(typeLabel('seaplane_base')).toBe('Seaplane base')
    expect(typeLabel('')).toBe('Unknown')
  })
})
