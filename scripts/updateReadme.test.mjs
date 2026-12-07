// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { categoriesWithoutBlock, countBadge, existingDescriptions, pickPreview, renderGallery, renderReadme } from './updateReadme.mjs'

const block = (category, body) => `<!-- plugins:${category}:start -->\n${body}\n<!-- plugins:${category}:end -->`
const plugin = (overrides = {}) => ({
  path: 'plugins/live-data/example',
  name: 'Example',
  description: 'From the manifest',
  category: 'live-data',
  preview: undefined,
  ...overrides,
})

describe('renderReadme', () => {
  it('lists a new plugin with its manifest description', () => {
    const readme = renderReadme(`# Plugins\n${block('live-data', '_No plugins yet._')}\nAfter`, [plugin()])
    assert.match(readme, /\| {2}\| \[Example\]\(plugins\/live-data\/example\) \| From the manifest \|/)
    assert.ok(readme.startsWith('# Plugins\n') && readme.endsWith('\nAfter'))
  })

  it('keeps a description a maintainer already wrote', () => {
    const table = '| Preview | Plugin | What it does |\n|---|---|---|\n|  | [Example](plugins/live-data/example) | Hand written \\| kept |'
    assert.match(renderReadme(block('live-data', table), [plugin()]), /Hand written \\\| kept \|$/m)
  })

  it('shows the preview when the plugin has one', () => {
    assert.match(renderReadme(block('live-data', ''), [plugin({ preview: 'preview.webp' })]), /<img src="plugins\/live-data\/example\/media\/preview\.webp"/)
  })

  it('sorts by name and leaves categories without plugins empty', () => {
    const readme = renderReadme(`${block('live-data', '')}\n${block('planning', 'stale')}`, [plugin({ name: 'Zed', path: 'plugins/live-data/zed' }), plugin()])
    assert.ok(readme.indexOf('[Example]') < readme.indexOf('[Zed]'))
    assert.match(readme, /plugins:planning:start -->\n_No plugins yet\._\n/)
  })

  it('escapes a pipe in a manifest description', () => {
    assert.match(renderReadme(block('live-data', ''), [plugin({ description: 'a | b' })]), /a \\\| b \|$/m)
  })
})

describe('existingDescriptions', () => {
  it('reads rows written before the preview column existed', () => {
    const descriptions = existingDescriptions('| Plugin | What it does |\n|---|---|\n| [Example](plugins/live-data/example) | Old row |')
    assert.equal(descriptions.get('plugins/live-data/example'), 'Old row')
  })
})

describe('categoriesWithoutBlock', () => {
  it('names a category that has plugins but no README block', () => {
    assert.deepEqual(categoriesWithoutBlock(block('live-data', ''), [plugin(), plugin({ category: 'demos' })]), ['demos'])
  })
})

describe('renderGallery', () => {
  const tile = (name, path) => plugin({ name, path, tile: { mobile: `assets/gallery/${name}-mobile.svg`, desktop: `assets/gallery/${name}-desktop.svg` } })

  it('links every tile to its plugin folder, sorted by name', () => {
    const gallery = renderGallery([tile('Zed', 'plugins/utilities/zed'), tile('Alpha', 'plugins/live-data/alpha')])
    assert.match(gallery, /<a href="plugins\/live-data\/alpha"><picture><source media="\(min-width: 768px\)" srcset="assets\/gallery\/Alpha-desktop\.svg" \/><img src="assets\/gallery\/Alpha-mobile\.svg"/)
    assert.ok(gallery.indexOf('Alpha') < gallery.indexOf('Zed'))
  })

  it('starts a new row after four tiles', () => {
    const gallery = renderGallery(['A', 'B', 'C', 'D', 'E'].map((name) => tile(name, `plugins/utilities/${name}`)))
    assert.equal(gallery.match(/<tr>/g).length, 2)
  })

  it('says so when there are no plugins', () => {
    assert.equal(renderGallery([]), '_No plugins yet._')
  })
})

describe('countBadge', () => {
  it('says how many plugins there are', () => {
    assert.match(countBadge(2), /badge\/plugins-2-.*alt="2 plugins"/)
    assert.match(countBadge(1), /alt="1 plugin"/)
  })
})

describe('pickPreview', () => {
  it('prefers a named preview over any other image', () => {
    assert.equal(pickPreview(['poster.jpg', 'preview.png', 'preview.webp']), 'preview.webp')
  })

  it('falls back to the first other image when there is no named preview', () => {
    assert.equal(pickPreview(['teaser.mp4', 'screenshot.PNG', 'map.jpg']), 'map.jpg')
  })

  it('returns nothing when media holds no image', () => {
    assert.equal(pickPreview(['teaser.mp4']), undefined)
    assert.equal(pickPreview([]), undefined)
  })
})
