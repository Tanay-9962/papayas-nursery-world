// What every person in the nursery says. Edit freely. **double asterisks** = highlighted words.
// The characters and their lines are illustrative (imagined); business details that are not documented
// (delivery, payment methods) are marked as assumptions in the Research & Assumptions panel.

export const DIALOGUE = {
  greeter: { name: 'Sunil', role: 'Greeter at the gate', mood: 'cheerful, chatty', lines: [
    '**Namaskar!** Welcome to **Papaya’s Nursery**!',
    'Billing and enquiries are at the **counter on your right**. The flower beds are **straight ahead**.',
    'Take a **blue crate** from the shop hut if you plan to pick a few plants. Most people do!',
  ] },
  cashier: { name: 'Prakash', role: 'Billing counter', mood: 'efficient, helpful', lines: [
    'Ready to pay? I can take **UPI** — just scan the QR on the counter — or cash.',
    'Buying a lot? Ask about **home delivery** for big orders and tall palms.',
    'Hosting an event? We also have **pots and plants on rent**.',
  ] },
  consultant: { name: 'Meera', role: 'Landscaping consultant', mood: 'confident, persuasive', lines: [
    'Short on floor space? A **green wall** turns a bare wall into a garden — **₹599 per sq ft**.',
    'Our **annual maintenance plan** is **₹12,000 a year**: monthly visits, spraying and organic care.',
    'We design and maintain gardens for homes, offices and factories across **Maharashtra**.',
  ] },
  payer: { name: 'Rohit', role: 'Customer at the counter', mood: 'pleased, in a hurry', lines: [
    'Seven plants and two pots — my balcony is going to look like a jungle.',
    'The staff will carry the crate to my scooter. **Dhanyavaad**, Papaya’s!',
  ] },
  waterer: { name: 'Sulochana tai', role: 'Waters the bed field', mood: 'warm, motherly', lines: [
    'These are **shevanti**, beta. They need water **twice a day** in this heat.',
    'They flower in full **just before Diwali** — that’s when everyone comes for them.',
    'Water the soil, not the flowers. Wet petals spoil quickly.',
  ] },
  father: { name: 'Anil', role: 'Visitor with his family', mood: 'curious, budget-minded', lines: [
    'We came for **one tulsi** and now we’re looking at **hibiscus** too.',
    'My wife says the **red salvia** would brighten the front door. She’s usually right.',
  ] },
  mother: { name: 'Sneha', role: 'Visitor with her family', mood: 'decisive, green-fingered', lines: [
    'I always buy my **Diwali shevanti** here. They last for weeks if you keep them in sun.',
    'Next, the **money plant** for the kitchen window — it grows in a bottle of water.',
  ] },
  child: { name: 'Riya', role: 'Visiting with Aai and Baba', mood: 'excited', lines: [
    '**Aai**, can we take the **cactus** home? It’s so small and spiky!',
    'I want to see the **fish**! Baba said there are **orange ones**.',
  ] },
  'palm-carrier': { name: 'Ganesh', role: 'Carries plants for customers', mood: 'strong, good-humoured', lines: [
    'Big palms are heavy — so we carry them for you, from the **palm corner** to the counter.',
    'This **areca** is going to a new office in Satpur. It’ll clean their air nicely.',
  ] },
  filler1: { name: 'Laxmi', role: 'Fills polybags in the potting yard', mood: 'quiet, practical', lines: [
    'Every bag gets the same mix: **red soil**, **compost** and **coco-peat**.',
    'The coco-peat keeps it light and holds water. The **vermicompost** feeds the plant.',
  ] },
  filler2: { name: 'Shanta', role: 'Fills polybags in the potting yard', mood: 'shy, few words', lines: [
    'Hundreds of bags a day… my hands know the measure now.',
    'Press the soil gently. Too tight, and the roots cannot breathe.',
  ] },
  barrow: { name: 'Raju', role: 'Moves soil and plants by wheelbarrow', mood: 'busy, joking', lines: [
    'Mind the wheelbarrow! **Freshly potted plants** going out to the beds.',
    'Soil heap to the beds and back — I must walk ten kilometres a day!',
  ] },
  feeder: { name: 'Imran', role: 'Aquarium keeper', mood: 'playful', lines: [
    'New to fish? Start with **guppies** or **platies** — hardy, colourful, very forgiving.',
    'Feed **once or twice a day**, only what they finish in **two minutes**. Overfeeding is the usual mistake!',
    'The **angelfish** look calm, but they boss the guppies around. Keep them apart.',
  ] },
  respacer: { name: 'Kamala', role: 'Re-spaces the stock beds', mood: 'patient, careful', lines: [
    'Young plants need room as they grow, so I **spread the pots out** every few weeks.',
    'When these fill out, they move to the **front display beds**.',
  ] },
  headload: { name: 'Parvati', role: 'Carries plants to the shade houses', mood: 'steady, smiling', lines: [
    'Fresh **ferns** for the shade house — they don’t like the open sun.',
    'Carrying on the head is easier than it looks. Straight back, small steps!',
  ] },
  deck1: { name: 'Karan', role: 'Visitor on the greenhouse deck', mood: 'photo-hunting', lines: [
    'This **pool and deck** is the spot everyone photographs on Instagram.',
    'Those **alocasia** leaves are bigger than my umbrella.',
  ] },
  deck2: { name: 'Priya', role: 'Visitor on the greenhouse deck', mood: 'dreamy, plant-lover', lines: [
    'I want a **jade plant** for my desk. They say it brings good luck.',
    'It’s so **humid** in here — no wonder the tropical plants love it.',
  ] },
  gardener: { name: 'Vasant kaka', role: 'Greenhouse gardener', mood: 'proud expert', lines: [
    'You know why they call **alocasia** the **elephant ear**? Look at the size of that leaf!',
    'They love **humidity** — that’s why we grow them here, beside the water.',
    'In dry Nashik air the leaf edges go brown. Under the film, they stay **glossy**.',
  ] },
  tunnel: { name: 'Anjali', role: 'Visitor in the shade tunnel', mood: 'thoughtful', lines: [
    'It’s so much cooler under the **shade net**. My plants at home would love this.',
    'I’m looking for a **raphis palm** for the living room — low light, no fuss.',
  ] },
  'pots-browser': { name: 'Faraz', role: 'Choosing pots in the pavilion', mood: 'picky, stylish', lines: [
    'White **ceramic** for the living room, **terracotta** for the balcony…',
    'These **cobalt urns** are tempting. I’d need a car, not a scooter!',
  ] },
  'to-scooter': { name: 'Mahesh', role: 'Carries plants out to vehicles', mood: 'quick, cheerful', lines: [
    'Taking this palm to the **scooter on the lay-by** — the customer is waiting.',
    'Tie the pot low and ride slowly. **Dhanyavaad** for shopping with us!',
  ] },
};
