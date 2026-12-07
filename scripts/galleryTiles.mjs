// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { REPO_ROOT } from './pluginFiles.mjs'

export const GALLERY_DIR = 'assets/gallery'
export const TILE_SHAPES = {
  mobile: { width: 240, height: 240, corner: 53 },
  desktop: { width: 320, height: 200, corner: 12 },
}
const TILE_QUALITY = 45
const TILE_VERSION = 2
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

/** A rounded tile in CDT orange with the plugin's name, for plugins without a preview. */
export function placeholderSvg(name, { width, height, corner } = TILE_SHAPES.mobile) {
  const lines = wrapName(name)
  const firstBaseline = height / 2 - ((lines.length - 1) * LINE_HEIGHT) / 2 + FONT_SIZE / 3
  const text = lines.map((line, index) => `<tspan x="50%" y="${firstBaseline + index * LINE_HEIGHT}">${escapeXml(line)}</tspan>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(name)}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d4673a"/><stop offset="1" stop-color="#c05520"/></linearGradient></defs>
<rect width="${width}" height="${height}" rx="${corner}" fill="url(#g)"/>
<text text-anchor="middle" font-family="Roboto, Segoe UI, Helvetica, Arial, sans-serif" font-size="${FONT_SIZE}" font-weight="700" fill="#fff">${text}</text>
</svg>
`
}

/** Tile file name for a preview: its content hash changes the name, so GitHub's image cache never serves an old one. */
export function tileName(slug, variant, previewBytes) {
  const hash = createHash('sha256').update(`${TILE_VERSION}:${variant}:`).update(previewBytes).digest('hex').slice(0, 8)
  return `${slug}-${variant}-${hash}.webp`
}

/** One rounded rect per animation frame, stacked the way sharp lays frames out. */
export function frameMaskSvg({ width, height, corner }, frames) {
  const rects = Array.from({ length: frames }, (_, index) => `<rect y="${index * height}" width="${width}" height="${height}" rx="${corner}" fill="#fff"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height * frames}">${rects.join('')}</svg>`
}

async function renderTile(previewPath, outPath, shape) {
  const { default: sharp } = await import('sharp')
  const resized = await sharp(previewPath, { animated: true }).resize(shape.width, shape.height, { fit: 'cover' }).toBuffer()
  const { pages = 1 } = await sharp(resized, { animated: true }).metadata()
  await sharp(resized, { animated: true })
    .ensureAlpha()
    .composite([{ input: Buffer.from(frameMaskSvg(shape, pages)), top: 0, left: 0, blend: 'dest-in' }])
    .webp({ quality: TILE_QUALITY, effort: 6, loop: 0 })
    .toFile(outPath)
}

function writeIfChanged(path, content) {
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return
  writeFileSync(path, content)
}

async function writeTile(dir, plugin, variant) {
  const shape = TILE_SHAPES[variant]
  const name = plugin.previewPath ? tileName(plugin.slug, variant, readFileSync(plugin.previewPath)) : `${plugin.slug}-${variant}.svg`
  const target = join(dir, name)
  if (plugin.previewPath && !existsSync(target)) await renderTile(plugin.previewPath, target, shape)
  if (!plugin.previewPath) writeIfChanged(target, placeholderSvg(plugin.name, shape))
  return name
}

/** Writes each plugin's mobile and desktop tiles, removes tiles no plugin uses, and returns them by plugin path. */
export async function updateTiles(plugins) {
  const dir = join(REPO_ROOT, GALLERY_DIR)
  mkdirSync(dir, { recursive: true })
  const tiles = new Map()
  for (const plugin of plugins) {
    const mobile = await writeTile(dir, plugin, 'mobile')
    const desktop = await writeTile(dir, plugin, 'desktop')
    tiles.set(plugin.path, { mobile: `${GALLERY_DIR}/${mobile}`, desktop: `${GALLERY_DIR}/${desktop}` })
  }
  const used = new Set([...tiles.values()].flatMap(Object.values).map((tile) => tile.slice(GALLERY_DIR.length + 1)))
  for (const file of readdirSync(dir).filter((file) => !used.has(file))) rmSync(join(dir, file))
  return tiles
}
