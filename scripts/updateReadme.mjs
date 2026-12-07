// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { updateTiles } from './galleryTiles.mjs'
import { findPlugins, REPO_ROOT, repoPath } from './pluginFiles.mjs'

export const PREVIEW_FILES = ['preview.webp', 'preview.gif', 'preview.png', 'preview.jpg']
const IMAGE_FILE = /\.(webp|gif|png|jpe?g|avif)$/i
const README = join(REPO_ROOT, 'README.md')
const GALLERY_COLUMNS = 4
const DESKTOP_MEDIA = '(min-width: 768px)'
const COUNT_BADGE = /<img src="https:\/\/img\.shields\.io\/badge\/plugins-\d+-[^"]*" alt="\d+ plugins?" \/>/
const GALLERY_BLOCK = /<!-- plugins-gallery:start -->\n[\s\S]*?<!-- plugins-gallery:end -->/
const PREVIEW_WIDTH = 240
const EMPTY = '_No plugins yet._'
const HEADER = '| Preview | Plugin | What it does |\n|---|---|---|'
const BLOCK = /<!-- plugins:([a-z0-9-]+):start -->\n[\s\S]*?<!-- plugins:\1:end -->/g

const escapeCell = (text) => String(text).replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')

function splitCells(row) {
  return row.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.trim())
}

/** Descriptions already in the README, by plugin path, so a maintainer's wording survives a regeneration. */
export function existingDescriptions(readme) {
  const descriptions = new Map()
  for (const row of readme.split('\n').filter((line) => line.startsWith('|'))) {
    const cells = splitCells(row)
    const path = /\]\((plugins\/[^)]+)\)/.exec(cells.at(-2) ?? '')?.[1]
    if (path) descriptions.set(path, cells.at(-1))
  }
  return descriptions
}

function renderRow(plugin, descriptions) {
  const preview = plugin.preview
    ? `<a href="${plugin.path}"><img src="${plugin.path}/media/${plugin.preview}" width="${PREVIEW_WIDTH}" alt="${escapeCell(plugin.name)}" /></a>`
    : ''
  const description = descriptions.get(plugin.path) ?? escapeCell(plugin.description ?? '')
  return `| ${preview} | [${escapeCell(plugin.name)}](${plugin.path}) | ${description} |`
}

function renderTable(plugins, descriptions) {
  if (plugins.length === 0) return EMPTY
  const rows = plugins.toSorted((a, b) => a.name.localeCompare(b.name)).map((plugin) => renderRow(plugin, descriptions))
  return `${HEADER}\n${rows.join('\n')}`
}

/** Rewrites each `plugins:<category>` block from the plugins on disk; `plugins` is plain data so this stays pure. */
export function renderReadme(readme, plugins) {
  const descriptions = existingDescriptions(readme)
  return readme.replace(BLOCK, (_, category) => {
    const table = renderTable(plugins.filter((plugin) => plugin.category === category), descriptions)
    return `<!-- plugins:${category}:start -->\n${table}\n<!-- plugins:${category}:end -->`
  })
}

export function categoriesWithoutBlock(readme, plugins) {
  const blocks = new Set([...readme.matchAll(BLOCK)].map((match) => match[1]))
  return [...new Set(plugins.map((plugin) => plugin.category))].filter((category) => !blocks.has(category))
}

function renderGalleryCell(plugin) {
  const name = escapeCell(plugin.name)
  return `<td align="center" width="${100 / GALLERY_COLUMNS}%"><a href="${plugin.path}"><picture><source media="${DESKTOP_MEDIA}" srcset="${plugin.tile.desktop}" /><img src="${plugin.tile.mobile}" alt="${name}" /></picture></a><br /><sub><b>${name}</b></sub></td>`
}

/** A grid of every plugin's tile, landscape on desktop and rounded square on mobile, each linking to its folder. */
export function renderGallery(plugins) {
  const sorted = plugins.toSorted((a, b) => a.name.localeCompare(b.name))
  if (sorted.length === 0) return EMPTY
  const rows = []
  for (let start = 0; start < sorted.length; start += GALLERY_COLUMNS) {
    rows.push(`<tr>\n${sorted.slice(start, start + GALLERY_COLUMNS).map(renderGalleryCell).join('\n')}\n</tr>`)
  }
  return `<table>\n${rows.join('\n')}\n</table>`
}

export function countBadge(count) {
  return `<img src="https://img.shields.io/badge/plugins-${count}-d4673a?style=flat-square" alt="${count} plugin${count === 1 ? '' : 's'}" />`
}

function replaceGallery(readme, plugins) {
  return readme.replace(COUNT_BADGE, () => countBadge(plugins.length)).replace(GALLERY_BLOCK, () => `<!-- plugins-gallery:start -->\n${renderGallery(plugins)}\n<!-- plugins-gallery:end -->`)
}

/** The named preview if there is one, else the first other image in `media/`, else nothing. */
export function pickPreview(mediaFiles) {
  return PREVIEW_FILES.find((file) => mediaFiles.includes(file)) ?? mediaFiles.filter((file) => IMAGE_FILE.test(file)).toSorted()[0]
}

function readPlugin(dir) {
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
  const mediaDir = join(dir, 'media')
  const preview = pickPreview(existsSync(mediaDir) ? readdirSync(mediaDir) : [])
  return {
    path: repoPath(dir),
    slug: manifest.slug,
    name: manifest.messages?.en?.name ?? manifest.name ?? manifest.slug,
    description: manifest.messages?.en?.description ?? manifest.description,
    category: manifest.category,
    preview,
    previewPath: preview && join(dir, 'media', preview),
  }
}

async function main() {
  const readme = readFileSync(README, 'utf8')
  const plugins = findPlugins().map(readPlugin)
  for (const category of categoriesWithoutBlock(readme, plugins)) {
    console.warn(`⚠ no <!-- plugins:${category}:start --> block in README.md; its plugins are not listed`)
  }
  const tiles = await updateTiles(plugins)
  const next = replaceGallery(renderReadme(readme, plugins), plugins.map((plugin) => ({ ...plugin, tile: tiles.get(plugin.path) })))
  if (next === readme) return console.log('✔ README.md plugin tables are up to date')
  writeFileSync(README, next)
  console.log('✔ README.md plugin tables updated')
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
