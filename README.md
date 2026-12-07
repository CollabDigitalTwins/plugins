<div align="center">
  <br />
  <img src="https://github.com/collabdt/docs/raw/main/static/img/cdt-logo.svg" alt="Collab Digital Twins Logo" height="72" />
  <br /><br />

  <h1>CDT COMMUNITY PLUGINS</h1>

  <p><strong>Open-source plugins for the Collab Digital Twins platform, built and shared by the community</strong></p>

  <p>
    <a href="https://docs.collabdt.org/docs/plugins/overview">Plugin Docs</a> ·
    <a href="#use-these-plugins">Use the plugins</a> ·
    <a href="#build-a-plugin">Build a plugin</a> ·
    <a href="CONTRIBUTING.md">Contributing</a> ·
    <a href="https://collabdt.org">Website</a>
  </p>

  <br />

  <a href="#plugins"><img src="https://img.shields.io/badge/plugins-2-d4673a?style=flat-square" alt="2 plugins" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--or--later-blue?style=flat-square" alt="AGPL-3.0-or-later" /></a>
  <a href="https://github.com/CollabDigitalTwins/plugins/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/CollabDigitalTwins/plugins/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@collabdt/core"><img src="https://img.shields.io/npm/v/@collabdt/core?style=flat-square&color=orange&label=%40collabdt%2Fcore" alt="@collabdt/core version" /></a>
  <a href="https://www.npmjs.com/package/@collabdt/plugin-kit"><img src="https://img.shields.io/npm/v/@collabdt/plugin-kit?style=flat-square&color=orange&label=%40collabdt%2Fplugin-kit" alt="plugin-kit version" /></a>
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square" alt="PRs welcome" />

  <br /><br />
  <hr />
  <br />
</div>

<div align="center">

<!-- plugins-gallery:start -->
<table>
<tr>
<td align="center" width="25%"><a href="plugins/live-data/airplanes"><picture><source media="(min-width: 768px)" srcset="assets/gallery/airplanes-desktop-dae5b9cf.webp" /><img src="assets/gallery/airplanes-mobile-f0e76f7e.webp" alt="Airplanes" /></picture></a><br /><sub><b>Airplanes</b></sub></td>
<td align="center" width="25%"><a href="plugins/live-data/wildfire-monitoring"><picture><source media="(min-width: 768px)" srcset="assets/gallery/wildfire-monitoring-desktop-aaa8a8fc.webp" /><img src="assets/gallery/wildfire-monitoring-mobile-d2521a89.webp" alt="Wildfire Monitoring" /></picture></a><br /><sub><b>Wildfire Monitoring</b></sub></td>
</tr>
</table>
<!-- plugins-gallery:end -->

</div>

---

## What is this?

[Collab Digital Twins](https://collabdt.org) (CDT) is an open-source, web-based digital twin platform for buildings and cities, with BIM, GIS and point clouds in one place. A **plugin** adds one feature to it, such as a live-data layer on the map, a tool in the BIM viewer, a legend, or a data page. The platform works without any plugin, and turning one on adds its feature.

This repository is where the community shares plugins. Anyone can read them, run them on their own CDT instance, learn from them, and contribute new ones through pull requests.

> **New here?** Start with [`wildfire-monitoring`](plugins/live-data/wildfire-monitoring). It is a complete, working plugin that draws live Canadian wildfires from public government feeds, and it is small enough to read in one sitting.

The [plugin documentation](https://docs.collabdt.org/docs/plugins/overview) is the source of truth for the plugin API, capabilities and registry. This README only covers how this repository works. When the two disagree, the docs win.

---

## Plugins

Plugins are grouped by category. Each category is a folder under `plugins/`.

### Live data

Real-time feeds on the map: transit, flights, sensors and hazards.

<!-- plugins:live-data:start -->
| Preview | Plugin | What it does |
|---|---|---|
| <a href="plugins/live-data/airplanes"><img src="plugins/live-data/airplanes/media/preview.webp" width="240" alt="Airplanes" /></a> | [Airplanes](plugins/live-data/airplanes) | Live aircraft worldwide (OpenSky Network): filter by country and altitude, follow a flight track, and show airports by size or find one by code |
| <a href="plugins/live-data/wildfire-monitoring"><img src="plugins/live-data/wildfire-monitoring/media/preview.webp" width="240" alt="Wildfire Monitoring" /></a> | [Wildfire Monitoring](plugins/live-data/wildfire-monitoring) | Active wildfires across Canada (CIFFC), with smoke, fire perimeter and Fire Weather Index overlays (ECCC, NRCan) |
<!-- plugins:live-data:end -->

### Planning

City and asset data turned into evidence for decisions, from permits to what-if scenarios.

<!-- plugins:planning:start -->
_No plugins yet._
<!-- plugins:planning:end -->

### Simulations

Scenarios played out on the twin: floods, outages, spills and emergencies.

<!-- plugins:simulations:start -->
_No plugins yet._
<!-- plugins:simulations:end -->

### Facility management

Running buildings day to day: spaces, assets and maintenance.

<!-- plugins:facility-management:start -->
_No plugins yet._
<!-- plugins:facility-management:end -->

### Utilities

General-purpose tools for the map and the BIM viewer.

<!-- plugins:utilities:start -->
_No plugins yet._
<!-- plugins:utilities:end -->

The gallery at the top and these tables are written from each plugin's manifest after a merge to `main`, so you don't need to edit them. A plugin's tile comes from its `media/preview.webp` (see [Show your plugin](#show-your-plugin)). If there is no preview, the first other image in `media/` is used, such as a screenshot. A plugin with no image gets a gray tile with its name. Maintainers can reword a description in its row, and the next update keeps the new wording.

---

## How a plugin reaches users

There are two paths, and **merging into this repository is neither of them on its own**:

1. **Your own instance.** If you run CDT yourself, mount this repository's `plugins/` folder (see [Use these plugins](#use-these-plugins)). Your administrators then choose which plugins to turn on.
2. **CDT-hosted instances** (such as [app.collabdt.org](https://app.collabdt.org)). Maintainers publish a reviewed version to the **CDT plugin registry**. A platform admin then shares it with each organization that wants it, and that organization's administrators turn it on.

Plugins run with the same privileges as the platform, so each path ends with a person deciding to trust the code. See [Security](#security).

---

## Repository layout

```
plugins/                          (this repository)
├── package.json                  npm run build | validate | check
├── scripts/                      build, validation and CI helpers
├── assets/gallery/               README gallery tiles, written by npm run readme
├── plugins/
│   ├── live-data/                real-time feeds, sensors, transit, IoT
│   ├── utilities/                general-purpose viewer and map tools
│   ├── facility-management/      operations, assets, space, maintenance
│   ├── planning/                 city data turned into evidence for decisions
│   ├── simulations/              scenarios played out on the twin
│   └── demos/                    scripted scenarios for presentations
└── .github/                      CI, CLA, templates, code owners
```

Each plugin lives in its own folder under its category, optionally inside one project folder:

```
plugins/<category>/<plugin>/
├── manifest.json                 slug, version, capabilities, translations
├── package.json                  build scripts, same version as the manifest
├── package-lock.json             committed: CI installs with npm ci
├── tsup.config.ts                pluginPreset() from @collabdt/plugin-kit
├── src/                          source
├── media/                        optional preview image and short clip (see Show your plugin)
├── dist/index.js                 the built bundle (gitignored)
└── README.md                     what it does, configuration, data sources
```

The folder name is only a convenience. **A plugin's identity is the `slug` in its manifest:** settings, translations, stored data and registry entries are all keyed by it, so a slug never changes once a plugin is merged.

---

## Use these plugins

You need a running CDT instance, either self-hosted from the Docker image or a local development build. Requires Node.js 22 or later.

**1. Fork, then clone.** Fork [CollabDigitalTwins/plugins](https://github.com/CollabDigitalTwins/plugins/fork) on GitHub, so you have your own copy to change and to open pull requests from. Then clone your fork into the folder your instance reads plugins from, and add the original as `upstream` to pull in new plugins:

```bash
cd /path/to/cdt/plugins
git clone https://github.com/<you>/plugins.git cdt-community-plugins
cd cdt-community-plugins
git remote add upstream https://github.com/CollabDigitalTwins/plugins.git
git pull upstream main     # later, to get updates
```

**2. Build** the plugins. `dist/` is not committed, and a plugin without `dist/index.js` is skipped:

```bash
npm run build
```

`npm run build` only rebuilds what changed, so later runs take seconds. It installs a plugin's dependencies when they are missing or its lockfile changed, carries on past a failing plugin, and lists the failures at the end. Use `npm run build -- --force` to rebuild everything.

**3. Point CDT at the folder.** `PLUGINS_DIR` is the folder that contains the clone. With Docker Compose:

```yaml
services:
  cdt:
    environment:
      PLUGINS_ENABLED: "true"
      PLUGINS_DIR: /app/plugins
    volumes:
      - ./plugins:/app/plugins:ro
```

For a local development build, set the same variables in the app's `.env`, using an absolute path for `PLUGINS_DIR`. Add `PLUGINS_DEV="true"` while developing, so a rebuilt plugin shows up on a browser refresh.

**4. Turn plugins on.** Open the **Plugins** page as an administrator. Built plugins are listed under **Found on this server**, and an administrator decides which ones run. Full walkthrough: [Mounting a plugin](https://docs.collabdt.org/docs/plugins/mounting-a-plugin).

### How CDT finds plugins

- Any folder holding a `manifest.json` is a plugin. CDT looks up to **five folders deep** below `PLUGINS_DIR`, so `cdt-community-plugins/plugins/<category>/<project>/<plugin>` is the deepest a plugin can sit.
- It skips `node_modules`, `dist`, `build`, `out`, `coverage` and dot-folders, does not follow symlinks, and never looks for a plugin inside another plugin.
- A plugin with an invalid manifest or no `dist/index.js` is skipped, and the server log names it and the reason.
- **Two folders with the same `slug` are both skipped.** If you keep a personal copy of a plugin from here, change its slug.

To use only some plugins, clone sparsely:

```bash
git clone --filter=blob:none --sparse https://github.com/CollabDigitalTwins/plugins.git cdt-community-plugins
cd cdt-community-plugins
git sparse-checkout set plugins/live-data/wildfire-monitoring
```

---

## Build a plugin

The short version is below. The full steps, rules and review process are in **[CONTRIBUTING.md](CONTRIBUTING.md)**.

```bash
# fork on GitHub first, then:
git clone https://github.com/<you>/plugins.git cdt-community-plugins
cd cdt-community-plugins
git switch -c feat/<your-plugin>

cd plugins/<category>
npx create-cdt-plugin
cd <your-plugin>
npm install
npm run build
```

[`create-cdt-plugin`](https://www.npmjs.com/package/create-cdt-plugin) writes a manifest, an entry point, a working component and the build setup through [`@collabdt/plugin-kit`](https://www.npmjs.com/package/@collabdt/plugin-kit). Its preset bundles your plugin into the single file the platform serves, and **fails the build if you import a library the platform does not provide**, such as a second copy of React or three.js. Every prompt has a flag, e.g. `npx create-cdt-plugin --name "Room Inventory" --surface map.tools --yes`.

Then set `"category"` in `manifest.json` and `"license": "AGPL-3.0-or-later"` in `package.json`, write the plugin's README, add a [preview](#show-your-plugin), test it on a CDT instance, run `npm run check` from the repository root, and open a pull request.

The manifest fields CDT reads:

| Field | Required | Purpose |
|---|---|---|
| `slug` | yes | Identity and namespace. Lowercase letters, digits and single hyphens, max 64, unique in this repository. Never changes after merge |
| `name` | yes | Shown on the Plugins page |
| `version` | yes | Semver, kept equal to `package.json`. Each published version is immutable |
| `hostApi` | yes here | The plugin API it was built against. Use `1` |
| `capabilities` | yes | What the plugin may register, e.g. `map.layers`, `map.tools`, `bim.tools`, `viewer.legends`, `data.pages`. See [Capabilities](https://docs.collabdt.org/docs/plugins/all-capabilities) |
| `category` | yes here | Must match the category folder it lives in |
| `description`, `author`, `icon` | no | Shown on the Plugins page. `icon` is a [lucide](https://lucide.dev/icons/) name |
| `requiredPermissions` | no | Shown to an administrator before they turn the plugin on |
| `configSchema` | no | Settings an administrator can change without touching code |
| `messages` | no | Translations by locale (`en` required if present; `fr`, `es` welcome), folded under `plugins.<slug>` |

### Show your plugin

A short clip of your plugin in use helps people find it and understand it at a glance. **Please add one.** Plugins with a preview can also be featured in the [plugin gallery on collabdt.org](https://collabdt.org).

Put the files in a `media/` folder next to the manifest:

| File | What it is | Limit |
|---|---|---|
| `media/preview.webp` | Animated preview shown in the [plugin tables](#plugins) and at the top of your README. `.gif`, `.png` or `.jpg` also work | 1 MiB |
| `media/teaser.mp4` | Optional silent clip of up to about 12 seconds, used by the website gallery | 2 MiB |
| `media/poster.jpg` | Optional still frame for the clip | 1 MiB |

Keep it small: at most 3 MiB per plugin, checked by CI, because every clone of this repository downloads it. A 640 px wide, 10 fps preview made from a 12-second clip usually comes in under 1 MiB:

```bash
ffmpeg -i clip.mp4 -t 12 -vf "fps=10,scale=640:-2:flags=lanczos" -c:v libwebp_anim -q:v 55 -loop 0 -an media/preview.webp
ffmpeg -i clip.mp4 -t 12 -vf "scale=854:-2" -c:v libx264 -crf 30 -preset slow -an -movflags +faststart media/teaser.mp4
```

Show the plugin with public data only: no personal data, private buildings or credentials on screen. Adding or changing media doesn't need a version bump.

Learn more:

- [Create your first plugin](https://docs.collabdt.org/docs/plugins/create-your-first-plugin)
- [Building a plugin with AI](https://docs.collabdt.org/docs/plugins/building-a-plugin-with-ai)
- [Call an API without CORS](https://docs.collabdt.org/docs/plugins/proxied-feeds), for live feeds the browser cannot reach directly
- [Share and promote plugins](https://docs.collabdt.org/docs/plugins/plugin-registry), the registry flow

---

## What CI checks

Every pull request runs these checks. `npm run check` runs the same validation and build locally.

| Check | What it enforces |
|---|---|
| **Validate** | Manifest rules the platform enforces (slug, semver, `hostApi`, known capabilities), unique slugs, category matching its folder, `package.json` matching the manifest, a README and `package-lock.json`, the plugin-kit preset, SPDX headers on source files, no committed `dist/`, `node_modules/` or `.env`, `media/` within its [size limits](#show-your-plugin), and **a version bump for every changed plugin** |
| **Build** | For each changed plugin: `npm ci` with install scripts disabled, a type-check, the build (including the import guard), its tests if it has any, and the 5 MiB bundle limit |
| **Secret scan** | [TruffleHog](https://github.com/trufflesecurity/trufflehog) over the pull request's commits |
| **No AI attribution** | Commits credit people, not AI assistants |
| **CLA** | Every contributor has signed the [Contributor License Agreement](CLA.md) |

Passing CI is required, but it is not a security review. Maintainers still read the code.

---

## Versioning and publishing

- Versions follow [semver](https://semver.org): patch for fixes, minor for new features, major when a change breaks existing settings or removes something an administrator relied on.
- Bump `version` in **both** `manifest.json` and `package.json` in the same pull request as the change. Changes to the README or `media/` only keep their version.
- Published versions are **immutable**. A fix is always a new version.
- Only maintainers publish to the CDT registry, and only from merged code. Once a version is published, platform admins can share it with organizations and pin an organization to a version.

---

## Security

**Plugins run with the same privileges as the platform. There is no sandbox.** Read the code of any plugin before you turn it on, including plugins from this repository, and mount a commit or tag you have reviewed rather than a moving branch.

For contributors: never commit secrets, API keys or tokens. A feed that needs a key or does not send CORS headers goes through an allowlisted [proxied feed](https://docs.collabdt.org/docs/plugins/proxied-feeds) on the instance, never through a key in the bundle.

Found a vulnerability? Please report it privately, as described in [SECURITY.md](SECURITY.md).

---

## Licensing

Plugins in this repository are licensed under the [GNU Affero General Public License v3.0 or later](LICENSE). Every source file carries an `SPDX-License-Identifier: AGPL-3.0-or-later` header.

Contributors sign the same [Contributor License Agreement](CLA.md) used across CDT repositories. You keep the copyright in your work, and Collab Digital Twins can distribute it under both the AGPL and its commercial terms. You will be asked to sign it on your first pull request.

Data that plugins fetch belongs to its publishers and is governed by their terms, not by this licence. Each plugin's README names its sources.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

---

<div align="center">
  <sub>Stewarded by a Canadian not-for-profit organization for long-term public benefit.</sub>
</div>
