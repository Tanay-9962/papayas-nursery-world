// Plant placards: one entry per plant type in the world. Edit freely.
// Prices are approximate retail prices for Nashik / Maharashtra nurseries (₹, per pot or per plant), not
// Papaya's own price list — every price is shown with "approx.". `photo` points to an id in assets/photos/photos.json.
// sun: 'full' | 'part' | 'shade' · water: 'low' | 'medium' | 'high'

export const PLANTS = {
  shevanti:   { common: 'Shevanti (yellow)', local: 'शेवंती · Shevanti', botanical: 'Chrysanthemum morifolium', desc: 'Papaya’s winter and Diwali signature: dense mounds that flower in full before Diwali.', sun: 'full', water: 'high', price: 70, photo: 'z3_shevanti_mounds' },
  shevantiW:  { common: 'Shevanti (white)', local: 'शेवंती · Shevanti', botanical: 'Chrysanthemum morifolium', desc: 'The white-flowered shevanti, popular for puja and festival décor.', sun: 'full', water: 'high', price: 70, photo: 'z3_shevanti_mounds' },
  shevantiP:  { common: 'Shevanti (pink)', local: 'शेवंती · Shevanti', botanical: 'Chrysanthemum morifolium', desc: 'Pink pompom shevanti; pinch the tips for a rounder, fuller mound.', sun: 'full', water: 'high', price: 70, photo: 'z3_pink_chrysanthemum' },
  marigold:   { common: 'African marigold', local: 'झेंडू · Zendu (गेंदा)', botanical: 'Tagetes erecta', desc: 'The orange festival flower for torans and garlands; easy and fast to bloom.', sun: 'full', water: 'medium', price: 30, photo: 'z3_colorful_bed_rows' },
  salvia:     { common: 'Scarlet sage', local: 'साल्व्हिया · Salvia', botanical: 'Salvia splendens', desc: 'Upright spikes of red flowers; a bedding favourite that blooms for months.', sun: 'full', water: 'medium', price: 40, photo: 'z3_beds_aisle_red_salvia' },
  vinca:      { common: 'Periwinkle (vinca)', local: 'सदाफुली · Sadaphuli', botanical: 'Catharanthus roseus', desc: '“Always flowering”: five-petal pink and white flowers that shrug off heat.', sun: 'full', water: 'low', price: 30, photo: null },
  petunia:    { common: 'Petunia', local: '', botanical: 'Petunia × atkinsiana', desc: 'Trumpet flowers for winter beds and hanging baskets; dislikes heavy rain.', sun: 'full', water: 'medium', price: 40, photo: null },
  hibiscus:   { common: 'Hibiscus', local: 'जास्वंद · Jaswand (गुड़हल)', botanical: 'Hibiscus rosa-sinensis', desc: 'Large red and peach flowers; offered to Ganpati. Feeds well and flowers all year.', sun: 'full', water: 'medium', price: 120, photo: 'z2_pots_pavilion_chrysanthemums' },
  bougain:    { common: 'Bougainvillea', local: 'बोगनवेल · Boganvel', botanical: 'Bougainvillea glabra', desc: 'Papery magenta bracts; flowers best when kept a little dry.', sun: 'full', water: 'low', price: 150, photo: null },
  green:      { common: 'Golden duranta', local: 'ड्युरांटा · Duranta', botanical: 'Duranta erecta ‘Gold Mound’', desc: 'A tough lime-green hedge shrub for borders and topiary.', sun: 'full', water: 'medium', price: 50, photo: 'z6_topiary_shrubs_aisle' },
  poinsettia: { common: 'Poinsettia', local: 'पॉइनसेटिया · Christmas flower', botanical: 'Euphorbia pulcherrima', desc: 'Red winter bracts that colour up as the days shorten; a December bestseller.', sun: 'part', water: 'medium', price: 250, photo: null },
  acalypha:   { common: 'Copperleaf', local: 'अकॅलिफा · Acalypha', botanical: 'Acalypha wilkesiana', desc: 'Copper, pink and green leaves; the hedge under the English sign.', sun: 'full', water: 'medium', price: 80, photo: 'z1_entrance_english_logo_wall' },
  young:      { common: 'Tulsi (holy basil)', local: 'तुळस · Tulas (तुलसी)', botanical: 'Ocimum tenuiflorum', desc: 'Young tulsi plants for home courtyards and balconies.', sun: 'full', water: 'medium', price: 40, photo: null },
  spider:     { common: 'Spider lily', local: '', botanical: 'Hymenocallis littoralis', desc: 'Glossy strap leaves and white spidery flowers in the monsoon.', sun: 'part', water: 'high', price: 60, photo: 'z1_entrance_marathi_sign_gate' },
  dracaena:   { common: 'Dracaena ‘Song of India’', local: '', botanical: 'Dracaena reflexa ‘Variegata’', desc: 'Yellow-edged leaves in fountains; good in bright corners indoors.', sun: 'part', water: 'low', price: 150, photo: 'z1_entrance_marathi_sign_gate' },
  croton:     { common: 'Croton', local: 'क्रोटन · Croton', botanical: 'Codiaeum variegatum', desc: 'Painted leaves in yellow, orange and red; colours best in bright light.', sun: 'full', water: 'medium', price: 120, photo: 'z3_wishbone_flowers_crotons' },
  agla:       { common: 'Aglaonema ‘Lipstick’', local: 'एग्लोनेमा · Aglaonema', botanical: 'Aglaonema commutatum hybrid', desc: 'Red-and-green leaves that tolerate low light; a top indoor gift plant.', sun: 'shade', water: 'low', price: 350, photo: 'z4_aglaonema_closeup' },
  pothos:     { common: 'Money plant', local: 'मनी प्लांट · Money plant', botanical: 'Epipremnum aureum', desc: 'The classic trailing vine for homes; roots easily in water.', sun: 'shade', water: 'low', price: 120, photo: 'z4_money_plant_hanging' },
  hanging:    { common: 'Money plant (hanging pot)', local: 'मनी प्लांट · Money plant', botanical: 'Epipremnum aureum ‘Golden’', desc: 'Sold in hanging pots with trailing vines for balconies and windows.', sun: 'shade', water: 'low', price: 250, photo: 'z4_money_plant_hanging' },
  syngonium:  { common: 'Arrowhead plant', local: 'सिंगोनियम · Syngonium', botanical: 'Syngonium podophyllum', desc: 'Arrow-shaped leaves that change shape as the plant grows.', sun: 'shade', water: 'medium', price: 150, photo: 'z4_shade_house_aisle' },
  fern:       { common: 'Boston fern', local: 'फर्न · Fern', botanical: 'Nephrolepis exaltata', desc: 'Arching fronds for humid, shaded corners; mist it often.', sun: 'shade', water: 'high', price: 180, photo: 'z4_shade_net_interior' },
  raphis:     { common: 'Lady palm (raphis)', local: 'रॅफिस पाम · Raphis palm', botanical: 'Rhapis excelsa', desc: 'Slow-growing fan palm for living rooms and offices.', sun: 'shade', water: 'medium', price: 600, photo: 'z4_raphis_palms' },
  areca:      { common: 'Areca palm', local: 'एरिका पाम · Areca palm', botanical: 'Dypsis lutescens', desc: 'Feathery clumping palm; one of the most popular indoor palms.', sun: 'part', water: 'medium', price: 350, photo: 'z6_date_palm_terracotta_pots' },
  alocasia:   { common: 'Giant elephant ear', local: 'अलोकेशिया · Alocasia', botanical: 'Alocasia macrorrhizos', desc: 'Leaves over a metre long; loves humidity and filtered light.', sun: 'part', water: 'high', price: 900, photo: 'z5_greenhouse_deck_pool_alocasia' },
  succulent:  { common: 'Echeveria', local: 'सक्युलंट · Succulent', botanical: 'Echeveria elegans', desc: 'Rosette succulent for sunny windowsills; water only when dry.', sun: 'full', water: 'low', price: 150, photo: 'z5_succulent_table' },
  cactus:     { common: 'Pincushion cactus', local: 'निवडुंग · Nivdung', botanical: 'Mammillaria spp.', desc: 'Small round cactus; needs bright sun and very little water.', sun: 'full', water: 'low', price: 100, photo: 'z5_succulent_table' },
  jade:       { common: 'Jade plant', local: 'जेड प्लांट · Jade', botanical: 'Crassula ovata', desc: 'Thick round leaves; a popular “good luck” gift.', sun: 'full', water: 'low', price: 200, photo: 'z5_jade_plant_benches' },
  seedlings:  { common: 'Seedling trays', local: 'रोपे · Rope', botanical: 'Assorted vegetables and flowers', desc: 'Young plants raised on coco-peat with drip irrigation, then potted on.', sun: 'part', water: 'high', price: 300, priceUnit: 'per tray', photo: 'z5_seedling_bed' },
  datepalm:   { common: 'Date palm', local: 'खजूर · Khajur', botanical: 'Phoenix sylvestris', desc: 'Tall feather palm for driveways and farmhouses.', sun: 'full', water: 'low', price: 1500, photo: 'z6_date_palm_terracotta_pots' },
  coconut:    { common: 'Coconut palm', local: 'नारळ · Naral', botanical: 'Cocos nucifera', desc: 'Coconut saplings for gardens and farms.', sun: 'full', water: 'medium', price: 250, photo: null },
  lemon:      { common: 'Lemon', local: 'लिंबू · Limbu', botanical: 'Citrus limon', desc: 'Fruits in pots within a year or two; reviewers mention lemon plants here.', sun: 'full', water: 'medium', price: 200, photo: null },
  mango:      { common: 'Mango (grafted)', local: 'आंबा · Amba', botanical: 'Mangifera indica', desc: 'Grafted Kesar and Alphonso saplings for gardens and farms.', sun: 'full', water: 'medium', price: 300, photo: null },
  jackfruit:  { common: 'Jackfruit', local: 'फणस · Phanas', botanical: 'Artocarpus heterophyllus', desc: 'Large evergreen fruit tree; reviewers mention jackfruit plants here.', sun: 'full', water: 'medium', price: 250, photo: null },
  bonsai:     { common: 'Ficus bonsai', local: 'बोन्साय · Bonsai', botanical: 'Ficus microcarpa', desc: 'Trained miniature trees on a brick plinth; needs regular pruning.', sun: 'part', water: 'medium', price: 2500, photo: null },
  topiary:    { common: 'Orange jasmine topiary', local: 'कामिनी · Kamini', botanical: 'Murraya paniculata', desc: 'Clipped balls with scented white flowers; a formal-garden favourite.', sun: 'full', water: 'medium', price: 800, photo: 'z6_topiary_shrubs_aisle' },
  chrysMagenta: { common: 'Pot chrysanthemum (magenta)', local: 'शेवंती · Shevanti', botanical: 'Chrysanthemum × morifolium', desc: 'Compact potted mums that line the path to the pots pavilion.', sun: 'full', water: 'high', price: 90, photo: 'z2_pots_pavilion_chrysanthemums' },
};

export const SUN = { full: 'Full sun', part: 'Part sun', shade: 'Shade' };
export const WATER = { low: 'Water lightly', medium: 'Water moderately', high: 'Water often' };

/** Where the hero-plant placards stand: [plantKey, x, z, facingYaw]. Bed placards are generated from the bed layout. */
export const HERO_PLACARDS = [
  ['spider', -8.2, 36.25, 0], ['dracaena', -4.2, 36.25, 0], ['croton', 5.2, 36.4, 0], ['acalypha', 9.8, 36.4, 0],
  ['alocasia', -53.6, -18.5, -Math.PI / 2], ['succulent', -65.3, -5.2, 0], ['cactus', -65.3, -18, -Math.PI / 2], ['jade', -67.9, -1.8, 0],
  ['agla', -47.5, 0.4, 0], ['pothos', -43, 0.4, 0], ['seedlings', -44.5, -15.4, 0],
  ['raphis', 33.6, 17.6, 0], ['fern', 40.6, 17.6, 0], ['syngonium', 44.4, 17.6, 0], ['hanging', 46.3, 8.6, Math.PI / 2],
  ['agla', 49, 7.0, 0], ['pothos', 52.4, 7.0, 0],
  ['datepalm', -44, 26.6, Math.PI / 2], ['areca', -44, 21.4, Math.PI / 2], ['lemon', -66, 14.1, 0], ['mango', -56, 14.1, 0], ['jackfruit', -46.5, 14.1, 0],
  ['bonsai', -53.6, 8.2, 0], ['topiary', -44, 16.4, Math.PI / 2], ['coconut', -60.5, 30.4, 0],
  ['chrysMagenta', 32.8, 21.6, Math.PI / 2], ['hibiscus', 30.6, 25.4, Math.PI / 2],
];
