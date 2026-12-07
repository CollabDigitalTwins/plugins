// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { REPO_ROOT } from './pluginFiles.mjs'

export const GALLERY_DIR = 'assets/gallery'
const TILE_SIZE = 240
const CORNER = Math.round(TILE_SIZE * 0.22)
const TILE_QUALITY = 45
const TILE_VERSION = 1
const LINE_LENGTH = 13
const FONT_SIZE = 24
const LINE_HEIGHT = 30

const escapeXml = (text) => String(text).replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`)

export function wrapName(name, lineLength = LINE_LENGTH) {
  return String(name).split(/\s+/).filter(Boolean).reduce((lines, word) => {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= lineLength) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
    return lines
  }, [])
}

/** A rounded square in CDT orange with the plugin's name, for plugins without a preview. */
export function placeholderSvg(name) {
  const lines = wrapName(name)
  const firstBaseline = TILE_SIZE / 2 - ((lines.length - 1) * LINE_HEIGHT) / 2 + FONT_SIZE / 3
  const text = lines.map((line, index) => `<tspan x="50%" y="${firstBaseline + index * LINE_HEIGHT}">${escapeXml(line)}</tspan>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_SIZE}" height="${TILE_SIZE}" viewBox="0 0 ${TILE_SIZE} ${TILE_SIZE}" role="img" aria-label="${escapeXml(name)}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4673a"/><stop offset="1" stop-color="#c05520"/></linearGradient></defs>
<rect width="${TILE_SIZE}" height="${TILE_SIZE}" rx="${CORNER}" fill="url(#g)"/>
<text text-anchor="middle" font-family="Roboto, Segoe UI, Helvetica, Arial, sans-serif" font-size="${FONT_SIZE}" font-weight="700" fill="#fff">${text}</text>
</svg>
`
}

/** Tile file name for a preview: its content hash changes the name, so GitHub's image cache never serves an old one. */
export function tileName(slug, previewBytes) {
  const hash = createHash('sha256').update(`${TILE_VERSION}:`).update(previewBytes).digest('hex').slice(0, 8)
  return `${slug}-${hash}.webp`
}

async function renderTile(previewPath, outPath) {
  const { default: sharp } = await import('sharp')
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_SIZE}" height="${TILE_SIZE}"><rect width="${TILE_SIZE}" height="${TILE_SIZE}" rx="${CORNER}" fill="#fff"/></svg>`)
  const resized = await sharp(previewPath, { animated: true }).resize(TILE_SIZE, TILE_SIZE, { fit: 'cover' }).toBuffer()
  await sharp(resized, { animated: true })
    .ensureAlpha()
    .composite([{ input: mask, tile: true, blend: 'dest-in' }])
    .webp({ quality: TILE_QUALITY, effort: 6, loop: 0 })
    .toFile(outPath)
}

function writeIfChanged(path, content) {
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return
  writeFileSync(path, content)
}

/** Writes each plugin's gallery tile, removes tiles no plugin uses, and returns the tile path by plugin path. */
export async function updateTiles(plugins) {
  const dir = join(REPO_ROOT, GALLERY_DIR)
  mkdirSync(dir, { recursive: true })
  const tiles = new Map()
  for (const plugin of plugins) {
    const name = plugin.previewPath ? tileName(plugin.slug, readFileSync(plugin.previewPath)) : `${plugin.slug}.svg`
    const target = join(dir, name)
    if (plugin.previewPath && !existsSync(target)) await renderTile(plugin.previewPath, target)
    if (!plugin.previewPath) writeIfChanged(target, placeholderSvg(plugin.name))
    tiles.set(plugin.path, `${GALLERY_DIR}/${name}`)
  }
  const used = new Set([...tiles.values()].map((tile) => tile.slice(GALLERY_DIR.length + 1)))
  for (const file of readdirSync(dir).filter((file) => !used.has(file))) rmSync(join(dir, file))
  return tiles
}
