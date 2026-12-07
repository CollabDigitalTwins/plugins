// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { describe, expect, it, vi } from 'vitest'

import { createTokenSource } from './token'

const CLIENT = { clientId: 'me-api-client', clientSecret: 's3cret' }
const granted = (token: string) => new Response(JSON.stringify({ access_token: token, expires_in: 1800 }), { status: 200 })

describe('createTokenSource', () => {
  it('posts the client credentials and reuses the token until shortly before expiry', async () => {
    let time = 0
    const request = vi.fn().mockResolvedValueOnce(granted('t1')).mockResolvedValueOnce(granted('t2'))
    const token = createTokenSource(request, () => time)

    expect(await token(CLIENT)).toBe('t1')
    const body = (request.mock.calls[0][1] as RequestInit).body as URLSearchParams
    expect(Object.fromEntries(body)).toEqual({ grant_type: 'client_credentials', client_id: 'me-api-client', client_secret: 's3cret' })

    time = 1_739_000
    expect(await token(CLIENT)).toBe('t1')
    time = 1_741_000
    expect(await token(CLIENT)).toBe('t2')
  })

  it('asks again for different credentials', async () => {
    const request = vi.fn().mockResolvedValueOnce(granted('t1')).mockResolvedValueOnce(granted('t2'))
    const token = createTokenSource(request, () => 0)

    await token(CLIENT)
    expect(await token({ ...CLIENT, clientSecret: 'other' })).toBe('t2')
  })

  it.each([[400], [401]])('reports HTTP %i as rejected credentials', async status => {
    const token = createTokenSource(vi.fn().mockResolvedValue(new Response('', { status })), () => 0)
    await expect(token(CLIENT)).rejects.toMatchObject({ kind: 'rejected' })
  })

  it('reports a network failure as unavailable', async () => {
    const token = createTokenSource(vi.fn().mockRejectedValue(new TypeError('offline')), () => 0)
    await expect(token(CLIENT)).rejects.toMatchObject({ kind: 'unavailable' })
  })
})
