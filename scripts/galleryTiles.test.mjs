// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { placeholderSvg, tileName, wrapName } from './galleryTiles.mjs'

describe('wrapName', () => {
  it('keeps short names on one line and wraps long ones at word breaks', () => {
    assert.deepEqual(wrapName('Airplanes'), ['Airplanes'])
    assert.deepEqual(wrapName('Wildfire Monitoring'), ['Wildfire', 'Monitoring'])
    assert.deepEqual(wrapName('OC Transpo live transit'), ['OC Transpo', 'live transit'])
  })
})

describe('placeholderSvg', () => {
  it('escapes the name', () => {
    const svg = placeholderSvg('Rock & <Roll>')
    assert.ok(!svg.includes('<Roll>') && svg.includes('&#38;'))
  })

  it('draws one line per wrapped part of the name', () => {
    assert.equal(placeholderSvg('Wildfire Monitoring').match(/<tspan/g).length, 2)
  })
})

describe('tileName', () => {
  it('changes when the preview changes, so a cached tile is never reused', () => {
    assert.match(tileName('airplanes', Buffer.from('a')), /^airplanes-[0-9a-f]{8}\.webp$/)
    assert.notEqual(tileName('airplanes', Buffer.from('a')), tileName('airplanes', Buffer.from('b')))
    assert.equal(tileName('airplanes', Buffer.from('a')), tileName('airplanes', Buffer.from('a')))
  })
})
