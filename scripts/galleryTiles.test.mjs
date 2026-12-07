// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { frameMaskSvg, placeholderSvg, TILE_SHAPES, tileName, wrapName } from './galleryTiles.mjs'

describe('wrapName', () => {
  it('keeps short names on one line and wraps long ones at word breaks', () => {
    assert.deepEqual(wrapName('Airplanes'), ['Airplanes'])
    assert.deepEqual(wrapName('Wildfire Monitoring'), ['Wildfire', 'Monitoring'])
    assert.deepEqual(wrapName('OC Transpo live transit'), ['OC Transpo', 'live', 'transit'])
    assert.deepEqual(wrapName('Bus stop map'), ['Bus stop', 'map'])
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
    assert.match(tileName('airplanes', 'mobile', Buffer.from('a')), /^airplanes-mobile-[0-9a-f]{8}\.webp$/)
    assert.notEqual(tileName('airplanes', 'mobile', Buffer.from('a')), tileName('airplanes', 'mobile', Buffer.from('b')))
    assert.equal(tileName('airplanes', 'mobile', Buffer.from('a')), tileName('airplanes', 'mobile', Buffer.from('a')))
  })
})

describe('frameMaskSvg', () => {
  it('puts one rounded rect at the top of every frame', () => {
    const svg = frameMaskSvg(TILE_SHAPES.desktop, 3)
    assert.deepEqual([...svg.matchAll(/<rect y="(\d+)"/g)].map((match) => Number(match[1])), [0, 200, 400])
    assert.match(svg, /height="600"/)
  })
})

describe('placeholderSvg', () => {
  it('takes the size and corner of the requested shape', () => {
    assert.match(placeholderSvg('X', TILE_SHAPES.desktop), /width="320" height="200" rx="12"/)
  })

  it('is gray with a centered white square card, never the brand orange', () => {
    const svg = placeholderSvg('X', TILE_SHAPES.desktop)
    assert.match(svg, /<rect x="90" y="30" width="140" height="140" rx="4" fill="#fff"\/>/)
    assert.ok(!/#d4673a|#c05520/i.test(svg))
  })
})
