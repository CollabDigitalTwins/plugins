// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it } from 'vitest'

import { countryCodeFor, countryCodeIndex } from './countries'

const index = countryCodeIndex([
  { code: 'CA', name: 'Canada' },
  { code: 'CI', name: 'Côte d\'Ivoire' },
  { code: 'KR', name: 'South Korea' },
  { code: 'RU', name: 'Russia' },
  { code: 'US', name: 'United States' },
  { code: 'ZZ', name: 'Unknown or unassigned country' },
])

describe('countryCodeFor', () => {
  it('matches an OpenSky country name to its ISO code', () => {
    expect(countryCodeFor(index, 'Canada')).toBe('CA')
    expect(countryCodeFor(index, 'united states')).toBe('US')
  })

  it('ignores accents and punctuation', () => {
    expect(countryCodeFor(index, 'Cote d’Ivoire')).toBe('CI')
  })

  it('knows the names OpenSky spells differently', () => {
    expect(countryCodeFor(index, 'Russian Federation')).toBe('RU')
    expect(countryCodeFor(index, 'Republic of Korea')).toBe('KR')
  })

  it('returns null rather than guess', () => {
    expect(countryCodeFor(index, 'Atlantis')).toBeNull()
    expect(countryCodeFor(index, 'Unknown or unassigned country')).toBeNull()
  })
})
