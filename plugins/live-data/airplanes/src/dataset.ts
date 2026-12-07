// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import type { DatasetRegistration } from '@collabdt/plugin-kit/types/ui'

export const LIVE_AIRCRAFT = 'airplanes-live-aircraft'

export const LIVE_AIRCRAFT_DATASET: DatasetRegistration = {
  id: LIVE_AIRCRAFT,
  name: 'Live Aircraft (OpenSky Network)',
  publisher: 'OpenSky Network · airportsapi.com',
  description: 'Aircraft positions worldwide from ADS-B receivers, moving every second between updates. Filter by country and altitude, follow a flight track and show airports from the Airplanes tool.',
  information: 'https://opensky-network.org/',
  live: true,
}
