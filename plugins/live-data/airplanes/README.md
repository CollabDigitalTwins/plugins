<a href="https://collabdt.org"><img src="https://github.com/collabdt/docs/raw/main/static/img/cdt-logo.svg" alt="Collab Digital Twins" height="48" /></a>

# Airplanes

<img src="media/preview.webp" width="640" alt="Airplanes: live aircraft and flight tracks on the CDT map" />

Live aircraft worldwide from the [OpenSky Network](https://opensky-network.org/), with flight
tracks and airports worldwide or per country. A plugin for the CDT platform contributing to
`map.datasets`, `map.tools` and `map.layers`.

- **Dataset** — "Live Aircraft (OpenSky Network)" under Datasets → Live Data. Applying it shows
  the planes and its eye toggle hides them. Nothing is fetched while planes are off.
- **Tool** — the Airplanes toolbar card: a "Live aircraft" switch, country of registration, a
  switch per altitude band, "Find a plane by code" (callsign or ICAO24, searched in the live
  feed), "Flight track of the selected plane", "Large airports worldwide", a
  "<country> airports" switch for the picked country with a switch per airport size, "Find an
  airport by code" (IATA or ICAO), and an optional OpenSky API client. The "Live aircraft" switch
  is the dataset's own tick in the Datasets menu (`usePluginDataset(id).apply()` / `.remove()`), so switching either one moves both.
- **Layer** — heading-rotated plane icons tinted by altitude, moved every second along their
  reported track and eased onto each new snapshot. Airports are dots coloured and sized by type:
  large red, medium orange, small green, heliports violet, seaplane bases teal. Hover shows a callsign or an airport's name and
  codes; clicking opens details.

## Data

| Source | Reached through | Notes |
|---|---|---|
| OpenSky `/states/all` | `/api/plugins/airplanes/proxy/states` | Whole world, about 1.6 MB, 4 credits per call |
| OpenSky `/tracks/all` | `/api/plugins/airplanes/proxy/tracks?icao24=…` | The clicked aircraft only |
| OpenSky token endpoint | the browser, directly | Only with your own API client |
| airportsapi.com airports | the browser, directly | No key; 100 per page, 150 requests a minute |

OpenSky's anonymous allowance is about 400 credits a day **per server**, shared by every user, so
anonymous polling runs every 60 s. A user who adds their own OpenSky API client (client id and
secret from their opensky-network.org account page) polls every 15 s against their own budget. The
browser exchanges it for a bearer token and the proxy forwards only that token. The client is kept
in this browser's `localStorage` and never reaches the CDT server.

airportsapi.com holds about 80,000 places, so the world layer loads large airports only (about
1,200 in 12 requests). A country loads its large airports first; each smaller size is a separate
load, and a big one (US small airports) can run past the rate limit, in which case loading pauses
a minute and carries on. Loaded pages are kept for the session and an interrupted load resumes
where it stopped.

## Build

```bash
npm install
npm test
npm run build
```

That writes `dist/index.js`. Mount the parent folder as `PLUGINS_DIR`, add the plugin to an
organization on the Plugins page, and turn it on.
