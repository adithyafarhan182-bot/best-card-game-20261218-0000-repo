// Card catalogue for Tide & Ember: four currents, told apart by colour AND shape.
// kind: strike (damage) · guard (shield) · surge (energy+draw) · mend (heal) · drain (damage+heal)
export const SUITS = {
  ember: { glyph: '▲', label: 'EMBER', colour: '#ff7a2f', beats: 'grove' },
  grove: { glyph: '◆', label: 'GROVE', colour: '#43d96b', beats: 'storm' },
  storm: { glyph: '✦', label: 'STORM', colour: '#b678ff', beats: 'tide' },
  tide:  { glyph: '●', label: 'TIDE',  colour: '#2fb9ff', beats: 'ember' },
};

// [name, suit, cost, power, kind, rules text]
const ROWS = [
  ['Cinder Jab',      'ember', 0, 3,  'strike', 'Deal 3. Cheap and cheerful.'],
  ['Ember Lance',     'ember', 1, 6,  'strike', 'Deal 6.'],
  ['Pyre Wave',       'ember', 2, 10, 'strike', 'Deal 10. The table shakes.'],
  ['Ashen Aegis',     'ember', 1, 7,  'guard',  'Gain 7 shield.'],
  ['Kindle',          'ember', 0, 1,  'surge',  'Gain 1 energy. Draw 1.'],
  ['Tide Slap',       'tide',  0, 3,  'strike', 'Deal 3.'],
  ['Riptide Cut',     'tide',  1, 6,  'strike', 'Deal 6.'],
  ['Leviathan Surge', 'tide',  3, 14, 'strike', 'Deal 14. Enormous.'],
  ['Moonpool Veil',   'tide',  1, 8,  'guard',  'Gain 8 shield.'],
  ['Second Current',  'tide',  1, 2,  'surge',  'Gain 2 energy. Draw 1.'],
  ['Thorn Dart',      'grove', 0, 3,  'strike', 'Deal 3.'],
  ['Rootbreaker',     'grove', 2, 9,  'strike', 'Deal 9.'],
  ['Bark Bulwark',    'grove', 1, 8,  'guard',  'Gain 8 shield.'],
  ['Sap Blessing',    'grove', 1, 6,  'mend',   'Heal 6.'],
  ['Seedburst',       'grove', 0, 1,  'surge',  'Gain 1 energy. Draw 1.'],
  ['Spark Needle',    'storm', 0, 4,  'strike', 'Deal 4.'],
  ['Arc Serpent',     'storm', 2, 9,  'strike', 'Deal 9.'],
  ['Static Halo',     'storm', 1, 7,  'guard',  'Gain 7 shield.'],
  ['Gale Tithe',      'storm', 2, 6,  'drain',  'Deal 6. Heal 4.'],
  ['Storm Offering',  'storm', 1, 2,  'surge',  'Gain 2 energy. Draw 1.'],
];

export const CARD_TYPES = ROWS.map(([name, suit, cost, power, kind, text], i) => ({
  id: `card-${i}`, name, suit, cost, power, kind, text,
}));

// A fresh shuffled deck: every type once, plus a second copy of the cheap cards.
export function buildDeck(rng) {
  const deck = [];
  for (const type of CARD_TYPES) {
    deck.push({ ...type, uid: `${type.id}-a` });
    if (type.cost <= 1) deck.push({ ...type, uid: `${type.id}-b` });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardByName(name) {
  const type = CARD_TYPES.find((c) => c.name === name);
  return { ...type, uid: `${type.id}-shot` };
}

// The current wheel: ember burns grove, grove grounds storm,
// storm shatters tide, tide douses ember. Winning suit deals +2.
export function suitBonus(attackSuit, guardSuit) {
  return SUITS[attackSuit]?.beats === guardSuit ? 2 : 0;
}

// Human sentence for the wheel, used by help text and the Keeper's hints.
export function wheelSentence() {
  return '▲ Ember burns ◆ Grove · ◆ Grove grounds ✦ Storm · ✦ Storm shatters ● Tide · ● Tide douses ▲ Ember';
}
