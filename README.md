# Papaya's Nursery, Nashik: walk it in 3D

A walkable, browser-based recreation of **Papaya's Nursery, Satpur, Nashik** (est. 1990): the entrance signs, the open polybag bed field, the shop hut, the greenhouse with its pool, the shade-net houses, the aquarium, the potting yard and the people who work there. It is an environment to explore, not a digital twin or a dashboard.

Live: https://tanay-9962.github.io/papayas-nursery-world/

![Arrival at the gate](screenshots/final/01_arrival_gate.png)

## Controls

| | Desktop | Phone |
|---|---|---|
| Move | W A S D / arrows (Shift to sprint) | left joystick |
| Look | mouse (click to lock) | drag on the right |
| Open a hotspot, placard or conversation | **E** or click | tap |
| Real photo on an open placard | **R** | 📷 button |
| Overview | **O** | Overview button |
| Present mode | **P**: Space pause, ← → step, Esc exit | ▶ Present |
| Night / day | **N** | 🌙 button |
| Hide the UI | **H** | |

## What's in it

- **Two modes:** *Explore* (walk or overview) and *Present* (10 cinematic info slides). Present flies smooth Catmull-Rom paths between stops and shows count-ups, popular picks, services and an animated customer journey. It closes at night.
- **Plant placards** on every plant type, with common, Marathi/Hindi and botanical names, care notes, an approximate ₹ price and the real photo (`js/plantData.js`).
- **Talk to the staff and customers:** 21 named people with short dialogue that includes Marathi where natural. They stop and face you (`js/dialogue.js`).
- **Hotspots** with smart zoom, an area switcher, a minimap, customer/stock flows, seasons (winter toran and diyas, monsoon rain, summer dust), a procedural soundscape and a research panel with sources, assumptions and estimates.
- **📷 Real vs 3D:** a lightbox puts the real photo beside the live 3D view. A gallery of all photos sits in the Research panel.

## Zones

Z0 lay-by and road · Z1 entrance and signs · Z2 shop hut and pots pavilion · Z3 bed field · Z4 shade-net houses and aquarium · Z5 greenhouse and pool · Z6 trees and palms · Z7 potting yard

## Sources and assumptions

Built from the project dossier, the layout diagram and 14 reference photos. Where the record was thin, the world states its estimates instead of inventing facts. Figures marked *approx.* or \* (plant counts, prices, the "popular picks") are estimates. All are listed in the in-app **Research** panel and in [NOTES.md](NOTES.md), along with the deliberate deviations (green sign leaf, no trees in the bed field, blue-grey haze, softened hero-08 light).

## Run it

It is a plain static site with no build step and nothing loaded from outside the folder (three.js 0.160.0 and all fonts are bundled in `assets/`).

```sh
cd papaya-world
python3 -m http.server 8000     # then open http://localhost:8000
```

Opening `index.html` straight from disk will not work, because ES modules need a server. Add `?q=low` to force the Low quality preset.

## Deploy

Copy the folder's contents (including the empty `.nojekyll`) to the root of a GitHub Pages branch. All paths are relative, so it works from a project sub-path such as `/papayas-nursery-world/`.

## Performance

- Everything repeated is instanced, and the scene draws ~140–300 calls.
- Beds, hero plants and trees switch level of detail by distance, and the greenhouse interior only draws when you are near it.
- Every shader variant (LOD levels, day and night lighting, shadows, bloom) compiles behind the loader, so nothing compiles mid-walk.
- Phones get the Low preset: smaller shadow map, no bloom, fewer particles, 1.25× pixel ratio.

## Gallery

| | |
|---|---|
| ![](screenshots/final/02_marathi_sign.png) | ![](screenshots/final/03_english_sign.png) |
| ![](screenshots/final/04_spine.png) | ![](screenshots/final/05_hero08_aisle.png) |
| ![](screenshots/final/06_shop_hut.png) | ![](screenshots/final/07_greenhouse_deck_pool.png) |
| ![](screenshots/final/08_shade_tunnel.png) | ![](screenshots/final/09_overview_day.png) |
| ![](screenshots/final/10_overview_night.png) | ![](screenshots/final/11_night_gate.png) |
| ![](screenshots/final/12_ui_walkthrough.png) | ![](screenshots/final/13_phone_arrival.png) |

## Files

`index.html` · `css/` · `js/` (one module per system: `world`, `beds`, `flora`, `buildings`, `interiors`, `zones`, `people`, `present`, `placards`, `talk`, `ui`, …) · `assets/` (logo, three.js, fonts, photos) · `screenshots/` · `NOTES.md`
