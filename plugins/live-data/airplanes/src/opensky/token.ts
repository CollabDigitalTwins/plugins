// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { FeedError, errorKind } from './feeds'

export interface Credentials { clientId: string; clientSecret: string }

const TOKEN_URL = 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token'
const REFRESH_EARLY_S = 60

/** Exchanges an OpenSky API client for a bearer token, reusing it until a minute before it expires. */
export function createTokenSource(request: typeof fetch = fetch, now: () => number = Date.now) {
  let cached: { for: string; token: string; expires: number } | null = null

  return async (credentials: Credentials): Promise<string> => {
    const key = `${credentials.clientId}\n${credentials.clientSecret}`
    if (cached?.for === key && now() < cached.expires) return cached.token

    let response: Response
    try {
      response = await request(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'client_credentials', client_id: credentials.clientId, client_secret: credentials.clientSecret }),
      })
    } catch {
      throw new FeedError('unavailable')
    }
    if (!response.ok) throw new FeedError(response.status === 400 ? 'rejected' : errorKind(response.status))

    const { access_token: token, expires_in: lifetime } = await response.json() as { access_token: string; expires_in: number }
    cached = { for: key, token, expires: now() + (lifetime - REFRESH_EARLY_S) * 1000 }
    return token
  }
}

export const openSkyToken = createTokenSource()
