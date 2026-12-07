<div align="center">
  <br />
  <img src="https://github.com/collabdt/docs/raw/main/static/img/cdt-logo.svg" alt="Collab Digital Twins Logo" height="56" />
  <br /><br />

  <h1>SIMULATIONS</h1>

  <p><strong>Scenarios played out on the twin</strong></p>

  <p>
    <a href="../../README.md">CDT Community Plugins</a> ·
    <a href="../../CONTRIBUTING.md">Contributing</a> ·
    <a href="https://docs.collabdt.org/docs/plugins/all-capabilities">Capabilities</a>
  </p>

  <br />
  <hr />
  <br />
</div>

## What belongs here?

Plugins in this section **run a scenario over the twin and show what follows**: water rising over the terrain, a part of the grid failing, a release drifting through a harbour, an incident unfolding across a neighbourhood.

They usually let someone set the inputs, step or animate the result over time, and save a scenario to compare or present later. Each one answers a "what if" question and shows who or what it affects.

---

## Examples

- Coastal and river flooding under a waterline that can be raised, lowered and animated
- Infrastructure outages: cut a line or a transformer and see which buildings lose service
- Spills and releases: where water, smoke or a contaminant drifts, and what it reaches
- Tabletop exercises: an emergency scenario played out step by step for responders

Plugins here usually register `map.layers`, `map.tools`, `viewer.legends`, `data.pages` and `ui.dialogs`.

---

## Guidelines

- **Say it is a simulation.** Results are labelled as modelled or illustrative on screen, never presented as measured data.
- **Declare the model and its assumptions.** Rates, thresholds, time steps and simplifications are shown in the UI and the README, and kept in one place in code.
- **Keep runs reproducible.** The same inputs give the same result. Seed anything random, and save scenarios with the inputs that produced them.
- **Separate real inputs from invented ones.** Live or published data (terrain, tide gauges, buildings) is labelled with its source; made-up events are labelled as made up.

---

## Adding a plugin

```bash
cd plugins/simulations
npx create-cdt-plugin
```

Set `"category": "simulations"` in its `manifest.json`, then follow [Step by step](../../CONTRIBUTING.md#step-by-step) in the contributing guide.
