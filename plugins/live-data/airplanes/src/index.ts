// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2025 Collab Digital Twins

import { AirplanesLayer } from './components/AirplanesLayer'
import { AirplanesTool } from './components/AirplanesTool'
import { LIVE_AIRCRAFT_DATASET } from './dataset'

import type { MapToolProps } from '@collabdt/plugin-kit/types/map'
import type { PluginContext } from '@collabdt/plugin-kit/types/ui'

// The dataset is what a user applies; the layer polls and draws only once `usePluginDataset` reports it applied.
export function activate(ctx: PluginContext<MapToolProps>): void {
  ctx.register('map.datasets', LIVE_AIRCRAFT_DATASET)
  ctx.register('map.tools', { id: 'airplanes', label: 'Airplanes', icon: 'Plane', component: AirplanesTool, stayActive: true })
  ctx.register('map.layers', { id: 'airplanes-layer', component: AirplanesLayer })
}
