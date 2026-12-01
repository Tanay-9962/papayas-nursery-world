# NOTES: Papaya's Nursery 3D world

## Decisions agreed with Tanay (before build)
- Guided tour follows the **layout diagram loop**: lay-by → gate → shop hut → main spine → greenhouse → rear beds → potting yard (short stop) → shade-net houses & aquarium → billing → vehicle.
- three.js 0.160.0 and all fonts are **bundled locally** in `assets/` (no CDN).
- Master-prompt dimensions win over the dossier: 140 × 70 m compound, 16 × 5 m pool, 30 × 36 m greenhouse.
- Marathi sign copies photo 01: a green leaf sits in the apostrophe position, and the second word ends in ज् as on the real wall.
- Hero-08 view: shop hut on the left, greenhouse domes behind on the right, looking roughly west.
- Hours stated as 8:30 am–7:00 pm. The night scene only shows the "open till 8:30" mood.

## Deviations from the master prompt (deliberate)
- **Sign leaves are green, not red.** Photos 01 and 02 (ground truth per §9) both show a green leaf apostrophe and a green rule under "NURSERY". The red leaf stays in the logo and UI accents.

- **No trees inside the bed field** (Tanay's direction, 1 Dec). The master prompt asked for ~14 rain trees through the beds; photo 08 and aerial 17 show an open bed field with trees only on the edges. Trees now stand outside the boundary, along the road and lay-by, one by the shop hut and in Z6.
- **Hero-08 light is softened locally**: the world default stays 5:15 pm gold; inside ~13 m of the hero-08 aisle the sun drops ~30 %, sky/hemisphere fill rises and the haze warms slightly, approximating photo 08's overcast look.
- **Haze colour**: pale blue-grey fog (`#D3D8D6`) instead of the prompt's `#EBD9B8`; the warm tone stays in the sky's horizon band only (Tanay's direction).
- **Pedestrian gate** added beside the Marathi wall (photo 01); the Marathi wall is shortened to x −9.1…−3.3 to make room.

## Performance notes
- Beds: near (< 28 m to the bed rectangle) = instanced polybags (edge rows) + instanced plants; far = one textured box per bed (instanced per bed type).
- Trees: full geometry < 60 m, crossed-quad billboards beyond; full trees everywhere in the overview.
- Night lights: every lamp registers an emissive bulb + halo; a pool of 6 real PointLights (4 on Low) sits on the lamps nearest the camera.
- Triangles per frame in the test renderer dropped from 1.6–2.0 M (checkpoint) to 0.3–0.75 M.

## Phase 3 (1 Dec, evening): realistic plants, all zones, people, UI, Present mode
- **Plants** (`js/flora.js`): a painted 16-cell leaf atlas + generated normal map; each plant is 6–34 folded, curled alpha leaf cards (hi < 8 m, lo to 24 m, textured box beyond). Real flower shapes: chrysanthemum/marigold pompoms, five-petal vinca, salvia spikes, hibiscus, bougainvillea bracts, ixora balls, petunia trumpets, all instanced with per-instance colour. Leaves get a cheap backlight term (glow when the low sun is behind them) instead of MeshPhysical transmission, which would add a full render pass. Wind sway grows towards the tips. Vertex AO darkens plant bases; a soft contact shadow sits under each bed.
- Checked against the photo pack: shevanti now forms dense leafy domes studded with small flowers (`z3_shevanti_mounds`, `z3_shevanti_field_rows`); greenhouse benches of red aglaonema + yellow-green pothos match `z5_greenhouse_benches_pothos`; tunnel palms are raphis-style strap fans (`z4_raphis_palms`).
- **Zones**: shade-net tunnels (raphis aisle; ferns, syngonium, hanging money plants), flat house benches, misting bursts every 30 s, aquarium racks with swimming instanced fish and bubbles, Z6 palm/fruit/bonsai/topiary rows, potting-yard dressing.
- **People**: 18 figures (teal saris with red borders, orange-red aprons, customers, a child) built as shared instanced parts (~13 draw calls total) with walk / water / fill / carry / head-load / push / feed / crouch loops. Walkers give way to the player and each other.
- **UI**: 13 leaf hotspots with smart zoom + ring highlight + Back; E-to-open; direct click on counter, urn, shevanti bed, sign, tanks, alocasia, soil heap; area switcher; overview zone labels; minimap; flows; research panel; help; seasons; mobile joystick.
- **📷 Real photo** lightbox (`js/photos.js`) reads `assets/photos/photos.json` only on first open: real photo on the left, live 3D view (camera glides to the zone) on the right, captions + source credit, arrows/keys, thumbnails. A "Real vs 3D" gallery sits in the Research panel.
- **Present mode** (`js/present.js`) replaces the old 9-step guided tour: 13 stops, eased Catmull-Rom flights (3–5 s) arcing over roofs with gentle banking, slow drift at each stop, caption card with a real-photo thumbnail and a timer ring, Play/Pause/Prev/Next, hold 10/12/15 s or Manual, Space/←/→/Esc, top progress bar, full screen on start, lighter plants during flights, a closing aerial that fades to night.
- **Sound** (`js/audio.js`): all procedural Web Audio.

## Zone checklist
| Zone | Footprint | Key pieces | Status |
|---|---|---|---|
| Z0 Lay-by + road | x −45…60, z 35…42; road z 42…56 | asphalt + dashes, dusty lay-by, 3 trees, scooters, hatchback, auto, tempo, passing traffic | |
| Z1 Entrance | x −10…12, z 27…35 | brick sign walls 7 × 2.8 m, gate 5 m at x=1, Devanagari + English letters, pavers, spider lily/dracaena/burgundy planting | |
| Café hut | x −18…−12, z 28…34 | 6×6 tiled hut, red parasol, 2 white wrought-iron tables | |
| Z2 Shop hut | x 14…26, z 26…34 | 12×8 hipped Mangalore roof, rafters, black fascia, L counter, POS, UPI standee, shelves, sign board, pendants, blue crates | |
| Z2b Pots pavilion | x 28…40, z 24…34 | dark hipped roof, ladder shelves of white pots, cobalt urns, iron stands, WELCOME board, chrysanthemum path | |
| Z3 Bed field | x −38…30, z −20…24 | ~30 beds 14×4, polybags, colour blocks, stakes + tags, hose, wheelbarrow, crates, shevanti sign | |
| Rear beds | x −38…30, z −35…−22 | dense green holding beds, worker re-spacing | |
| Z6 Trees & palms | x −70…−40, z 5…35 | palms, fruit saplings, bonsai plinth, topiary | |
| Z5 Greenhouse | x −70…−40, z −35…2 | 3 arched bays, 16×5 pool, orange deck, railing, alocasia, succulent benches, seedling trays | |
| Z4 Shade houses | x 32…70, z −12…22 | flat house 24×20, 2 tunnels 30×6, benches, money-plant pots, palms, misting; aquarium x 58…68, z 12…21 | |
| Z7 Potting yard | x 32…70, z −35…−14 | sheet-roof shed, soil heap, coco-peat sacks, polybag pyramids, tank, vermicompost, tempo; service gate x 62…67 | |

## Critique log
**Round 1 (checkpoint, 1 Dec).** Trees cluttered the bed field and read as dark shards. Beds read as green carpets, not polybags. Sign leaves were too small, the haze too beige, the shop roof too plain, and the street was empty. All were fixed in the "Go" pass: edge-only open canopies, polybag edge rows with brick edging and wet earth, 3× leaves, a Mangalore tile roof with lattices, a blue-grey haze, varied neighbours and parked vehicles.

**Round 2 (Phase 3 live, 1 Dec night).**
- *Stutter:* measured on the live site in Chromium on an Apple M3 (2048×1536 canvas). Steady render cost is 8–9 ms per frame, but the first view of the spine froze for ~530 ms, and the shade tunnel and overview for 50–160 ms. The cause was first-use shader compiles, plus whole-scene recompiles each time a night lamp light switched off out of range.
  - Fixes: all shader variants compile behind the loader (`warmup()` in `main.js`; the program count now stays at 202 through every view, night, overview and Present). Pool lights hold their visibility at night and only change intensity. Plant LOD timers are staggered and only re-upload when the near set changes. Tree LOD skips rewrites unless the camera moved more than 3 m.
- *Still open (accepted):* the café board shows a symbol rather than a menu, since no menu is on record. Popular picks and prices stay marked as estimates.
