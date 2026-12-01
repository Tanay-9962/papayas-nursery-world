// All visitor-facing text and camera viewpoints. Facts come from the research dossier;
// anything assumed is labelled as an assumption.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const ZONES = {
  Z0: 'Roadside lay-by', Z1: 'Entrance', Z2: 'Shop hut & pots', Z3: 'Bed field', Z4: 'Shade houses & aquarium', Z5: 'Greenhouse', Z6: 'Trees & palms', Z7: 'Potting yard',
};

/* ---------------- hotspots (leaf markers) ---------------- */
export const HOTSPOTS = [
  { id: 'arrival', zone: 'Z0', title: 'Arrival', marker: V(6, 2.6, 39.2), view: { pos: V(14, 4, 47), look: V(1, 1.2, 35.5) }, ring: [1, 37.5, 6],
    body: "Papaya's Nursery is a Nashik landmark at a busy junction where Trambakeshwar Road meets the Ambad, Satpur Colony and city roads. Visitors park along the roadside lay-by by car, scooter or auto-rickshaw. Reviews call it “easy to notice and reach”." },
  { id: 'entrance', zone: 'Z1', title: 'Entrance', marker: V(-5.6, 3.5, 35.7), view: { pos: V(-3.4, 1.7, 40.2), look: V(-5.6, 1.9, 35) }, ring: [-5.6, 36.2, 4], target: 'sign',
    body: "The red-brick entrance carries the name in Marathi and in English, with the leaf from the logo. Papaya's Nursery & Papaya's Garden Services Co. began in 1990 as a garden development and landscape company. It is run by Mr Pankaj Isnagar and Mrs Smita Pankaj Isnagar." },
  { id: 'cafe', zone: 'Z1', title: 'Café hut', marker: V(-15, 4.6, 31), view: { pos: V(-9, 2.1, 24.8), look: V(-15, 1.1, 31) }, ring: [-15, 31, 4.5],
    body: "A small tiled hut with white wrought-iron chairs and a red parasol stands near the entrance, as seen in the nursery's Instagram posts. Its exact use is not documented, so the furniture here is illustrative (research assumption)." },
  { id: 'billing', zone: 'Z2', title: 'Billing & Gift Gallery', marker: V(21.5, 3.6, 29.5), view: { pos: V(19.6, 1.65, 25.0), look: V(23.6, 1.1, 29.6) }, ring: [23.2, 29.6, 2.4], target: 'billing',
    body: "Customers bring their chosen plants here to pay, pick up fertilisers and gifts, and ask about services such as pots on rent, green walls and balcony makeovers. (Counter location is a research assumption: no photo of the billing desk was available.)" },
  { id: 'pots', zone: 'Z2', title: 'Pots & Planters', marker: V(34, 3.8, 29), view: { pos: V(34, 1.7, 21.2), look: V(34, 1.1, 28.5) }, ring: [34, 25.5, 3], target: 'urn',
    body: "Ceramic, terracotta, fibre and glazed planters sit on timber and steel racks. Co-owner Smita Isnagar also runs Aasmi Eco-friendly Planters. Pots and plants are also available on rent." },
  { id: 'beds', zone: 'Z3', title: 'Flower Beds', marker: V(1.5, 2.8, 10), view: { pos: V(3.3, 2.7, 21.5), look: V(-6, 0.3, 8) }, ring: [-5, 10, 6],
    body: "Thousands of plants grow in black polybags on Nashik's red earth, grouped by variety so each bed reads as a block of colour. Seasonal stars include shevanti (chrysanthemum), salvia, vinca, hibiscus and roses. Visitors describe it as “a nursery that has no end”." },
  { id: 'shevanti', zone: 'Z3', title: 'Seasonal Shevanti', marker: V(9.5, 1.8, 21.5), view: { pos: V(8, 1.5, 18.6), look: V(9, 0.3, 21.6) }, ring: [9.7, 21.5, 6.5],
    body: "Shevanti mounds are Papaya's signature in winter and around Diwali. They fill whole beds and the nursery's social media." },
  { id: 'shade', zone: 'Z4', title: 'Shade-net Houses', marker: V(35.5, 4.3, 19), view: { pos: V(35.5, 1.6, 20.6), look: V(35.5, 1.3, 6) }, ring: [35.5, 15, 3.5], target: 'shade',
    body: "Shade nets on steel frames filter the strong Deccan sun for indoor and foliage plants such as aglaonema, money plant, areca and raphis palms. Staff feed and tend them regularly." },
  { id: 'aquarium', zone: 'Z4', title: 'Aquarium', marker: V(63, 3.2, 16.6), view: { pos: V(61, 1.5, 16.9), look: V(63, 1.0, 13.2) }, ring: [63, 15, 3], target: 'tank',
    body: "Papaya's also sells aquarium fish. Visitors have spotted guppies, platies, angelfish, oscars and cichlids, including white tuxedo and golden guppies." },
  { id: 'greenhouse', zone: 'Z5', title: 'Greenhouse', marker: V(-52.5, 7.6, 1.6), view: { pos: V(-52.4, 1.6, -3.4), look: V(-55.5, 0.7, -16) }, ring: [-55.5, -12, 4], target: 'alocasia',
    body: "A large polytech greenhouse protects delicate indoor plants, succulents and young seedlings, with drip irrigation to the seedling beds. The timber deck beside the pool, with giant alocasia, is a favourite backdrop in the nursery's Instagram posts." },
  { id: 'trees', zone: 'Z6', title: 'Trees, Palms & Fruit Plants', marker: V(-55, 4.2, 22), view: { pos: V(-40.5, 2, 16), look: V(-58, 1.5, 22) }, ring: [-55, 20, 6],
    body: "Bigger plants such as palms, fruit plants (reviewers mention jackfruit and lemon) and bonsai are sold here, alongside herb and medicinal plants." },
  { id: 'potting', zone: 'Z7', title: 'Potting Yard', marker: V(57, 4.6, -30), view: { pos: V(56, 1.6, -22.4), look: V(57, 0.8, -30) }, ring: [57, -30, 5], target: 'heap',
    body: "Behind the scenes, staff fill polybags with soil, compost and coco-peat, propagate new plants and prepare vermicompost. The same nursery supplies Papaya's Garden Services, which develops and maintains gardens for industrial, commercial and residential clients across Maharashtra and India." },
  { id: 'rear', zone: 'Z3', title: 'Rear stock beds', marker: V(10, 2.2, -27.5), view: { pos: V(12, 2.6, -19.6), look: V(5, 0.3, -28) }, ring: [5, -28, 6],
    body: "Denser, less colourful holding beds of young plants wait here before they go on display; staff re-space pots and restock the front beds from them. (The exact layout of the rear beds is approximate.)" },
];

/* ---------------- area switcher ---------------- */
export const AREAS = [
  { id: 'arrival', zone: 'Z0', name: 'Arrival', sub: 'Lay-by on Trambakeshwar Rd' },
  { id: 'entrance', zone: 'Z1', name: 'Entrance', sub: 'Marathi & English sign walls' },
  { id: 'billing', zone: 'Z2', name: 'Billing & Gifts', sub: 'Shop hut' },
  { id: 'pots', zone: 'Z2', name: 'Pots Pavilion', sub: 'Ceramic racks & blue urns' },
  { id: 'beds', zone: 'Z3', name: 'Flower Beds', sub: 'The colour-block field' },
  { id: 'shade', zone: 'Z4', name: 'Shade Houses & Aquarium', sub: 'Tunnels, benches, fish' },
  { id: 'greenhouse', zone: 'Z5', name: 'Greenhouse & Pool', sub: 'Deck, pool, alocasia' },
  { id: 'trees', zone: 'Z6', name: 'Trees & Palms', sub: 'Palms, fruit plants, bonsai' },
  { id: 'potting', zone: 'Z7', name: 'Potting Yard', sub: 'Soil heap & bag filling' },
];

/* ---------------- presentation (cinematic tour, follows the customer journey) ---------------- */
// pose: camera position + look target; drift: 'orbit' | 'dolly' | 'pan'
export const STOPS = [
  { title: "Papaya's Nursery, Nashik", zone: 'Z3', pos: V(95, 70, 95), look: V(-5, 0, -2), drift: 'orbit', aerial: true,
    lines: ['A 30-year-old plant nursery and garden centre on Trambakeshwar Road, Satpur — run since 1990 by Pankaj and Smita Isnagar.', 'The real site is a 220 m diagonal strip; this model straightens it into a 140 × 70 m compound.'] },
  { title: 'Park & arrive', zone: 'Z0', pos: V(13, 3.2, 46.5), look: V(1, 1.3, 35.5), drift: 'pan',
    lines: ['Customers arrive by car, scooter or auto-rickshaw and park on the dirt lay-by beside the busy highway.', 'Reviews call the nursery “easy to notice and reach”; it sits at a major junction.'] },
  { title: 'The sign walls', zone: 'Z1', pos: V(-2.6, 1.7, 40.6), look: V(-4.8, 1.9, 35), drift: 'dolly',
    lines: ['Red-brick walls carry the name in Marathi — पापया’ज नर्सरी — and in English, each with a green leaf.', 'Spider lily, dracaena and acalypha line the base of the walls.'] },
  { title: 'Through the gate', zone: 'Z1', pos: V(1, 1.7, 38.6), look: V(1, 1.3, 20), drift: 'dolly',
    lines: ['A single public gate opens onto terracotta pavers, and the traffic noise falls away.', 'Assumption: a separate service gate at the east end handles deliveries.'] },
  { title: 'Shop hut & billing', zone: 'Z2', pos: V(19.4, 1.7, 24.6), look: V(23.4, 1.1, 29.6), drift: 'orbit',
    lines: ['Customers pick up a crate here, ask staff for help, and later pay for their plants, fertiliser and gifts.', 'Assumption: the billing counter is inside this tiled hut — no photo of the desk was available.'] },
  { title: 'Pots pavilion', zone: 'Z2', pos: V(34, 1.7, 20.8), look: V(34, 1.2, 28.5), drift: 'dolly',
    lines: ['Ceramic, terracotta, fibre and glazed planters on timber and steel racks, with cobalt urns in front.', 'Pots and plants are also available on rent.'] },
  { title: 'The bed field', zone: 'Z3', pos: V(29.3, 1.7, 18.9), look: V(-20, 0.6, 15.5), drift: 'dolly',
    lines: ['Thousands of black polybags on red earth, grouped by variety into blocks of colour — shevanti, salvia, vinca, hibiscus.', 'Staff water by hose and re-space the beds; visitors browse freely with no fixed route.'] },
  { title: 'Greenhouse, deck & pool', zone: 'Z5', pos: V(-52.4, 1.65, -3.2), look: V(-55.5, 0.7, -16), drift: 'dolly',
    lines: ['A polytech greenhouse shelters succulents, indoor plants and seedlings on drip lines.', 'The orange timber deck and turquoise pool with giant alocasia is a favourite Instagram backdrop.'] },
  { title: 'Trees & palms', zone: 'Z6', pos: V(-40.5, 2.2, 15.5), look: V(-58, 1.5, 22), drift: 'pan',
    lines: ['Bigger plants — palms, fruit saplings such as jackfruit and lemon, bonsai and topiary — are sold from this corner.', 'Staff carry the larger plants to the counter and the customer’s vehicle.'] },
  { title: 'Shade-net houses & aquarium', zone: 'Z4', pos: V(35.5, 1.65, 20.6), look: V(35.5, 1.3, 6), drift: 'dolly',
    lines: ['Shade nets filter the Deccan sun for aglaonema, money plant, areca and raphis palms; misters keep the air humid.', 'Next door, tank racks of guppies, platies and angelfish — Papaya’s also sells aquarium fish.'] },
  { title: 'Potting yard', zone: 'Z7', pos: V(56, 1.7, -22.2), look: V(57, 0.8, -30), drift: 'orbit',
    lines: ['Behind the scenes, staff fill polybags with red soil, compost and coco-peat — this is how plants are made.', 'The yard also stocks Papaya’s Garden Services, which builds and maintains gardens across Maharashtra.'] },
  { title: 'Back to billing — and home', zone: 'Z2', pos: V(10.5, 2.3, 30.8), look: V(4.5, 0.9, 38.5), drift: 'pan',
    lines: ['Plants are paid for at the counter (UPI or cash — assumed), then staff carry them out to the waiting scooter or car.', 'Reviews praise the “system of buying plants”.'] },
  { title: 'Open till evening', zone: 'Z5', pos: V(-10, 42, 70), look: V(-25, 2, -10), drift: 'orbit', aerial: true, night: true,
    lines: ['As the sun sets the greenhouse glows like a lantern and the pavilion’s white pots light up.', 'Hours: 8:30 am – 7:00 pm daily (website and Google).'] },
];

/* ---------------- research & assumptions ---------------- */
export const RESEARCH = {
  sources: [
    "papayasnursery.com — all 13 pages and 104 media files",
    "Instagram @papayasnurseryofficial — 39 posts and 20 highlight frames",
    "Google Maps listing — 14 captures, about 15 public reviews (4.3★, 712 reviews)",
    "YouTube vlogs — 6 videos, 149 frames",
    "Esri / Google satellite imagery (20 m grid) for the site footprint",
    "A 2026 LinkedIn intern post",
  ],
  assumptions: [
    "Billing counter: no photo exists; assumed inside the timber shop hut near the entrance.",
    "Exact layout: zone positions come from satellite imagery and photo cross-referencing. The real diagonal strip is straightened (here to 140 × 70 m).",
    "Dimensions are approximate, from a 20 m satellite grid and standard nursery practice — not measured on site.",
    "Service gate and stock route: assumed at the east end; not observed.",
    "Payment methods (UPI/cash), crates and trolleys: assumed, typical of Indian nurseries.",
    "Greenhouse interior, deck and pool: from Instagram (2025); which greenhouse holds the pool is assumed.",
    "Plant mix is seasonal; the world shows a winter / Diwali mix (shevanti) by default.",
    "Staff uniforms (teal saris, orange-red aprons) come from 2024–25 media and may not be daily wear.",
    "Website 'project' photos are client landscape projects, not the nursery, and are excluded.",
  ],
  deviations: [
    "Sign leaves are green, as in the photos (the prompt said red).",
    "No trees inside the bed field: photo 08 and the aerial show open sky over the beds.",
    "Café furniture and the potting-yard dressing are illustrative.",
  ],
};
