// Duel rules and state for Tide & Ember. Pure logic: no DOM in this file.
import { buildDeck, cardByName, suitBonus, SUITS } from './cards.js';

export const MAX_LIFE = 26;
export const HAND_SIZE = 5;

// Small deterministic RNG so demo/screenshot states are stable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDuelist(name, title) {
  return {
    name, title, hp: MAX_LIFE, maxHp: MAX_LIFE, shield: 0,
    energy: 3, maxEnergy: 3, hand: [], deck: [], discard: [],
  };
}

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const hero = makeDuelist('YOU', 'Wanderer of Currents');
  const keeper = makeDuelist('THE KEEPER', 'Guardian of the Gate');
  keeper.hp = 34; keeper.maxHp = 34; // the Gate's guardian is sturdier than you
  hero.deck = buildDeck(rng);
  keeper.deck = buildDeck(rng);
  const state = {
    hero, keeper, rng, seed,
    phase: 'title', // title | player | keeper | win | lose
    round: 1, stars: { hero: 0, keeper: 0 },
    intent: null, played: [], turnSuits: [], lastPower: 0, chain: 0,
    comboText: '', log: 'The Keeper is watching your hand…',
    events: [], // {kind, amount, side} drained by the renderer for floaters/sound
  };
  drawUpTo(state, hero, HAND_SIZE);
  drawUpTo(state, keeper, HAND_SIZE);
  return state;
}

export function drawUpTo(state, who, target) {
  while (who.hand.length < target) {
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0);
      shuffle(state.rng, who.deck);
      if (who.deck.length === 0) break;
    }
    who.hand.push(who.deck.pop());
  }
}

function shuffle(rng, pile) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
}

// Damage eats shield first; returns the life actually lost.
export function dealDamage(state, target, amount, side) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  state.events.push({ kind: through > 0 ? 'hit' : 'blocked', amount, side });
  return through;
}

export function heal(who, amount) {
  const before = who.hp;
  who.hp = Math.min(who.maxHp, who.hp + amount);
  return who.hp - before;
}

// Combo check for one played card. Three ways to combine, all readable:
//  RESONANCE — second card of a suit this turn: +2 power.
//  ASCENT    — power higher than your last card: +chain bonus.
//  WHEEL     — suit beats the Keeper's intent suit: +2 on strikes.
export function comboBonus(state, card) {
  const notes = [];
  let bonus = 0;
  if (state.turnSuits.includes(card.suit)) { bonus += 2; notes.push('RESONANCE +2'); }
  if (state.lastPower > 0 && card.power > state.lastPower) {
    bonus += 1;
    notes.push('ASCENT +1');
  }
  if (card.kind === 'strike' && state.intent?.suit) {
    const wheel = suitBonus(card.suit, state.intent.suit);
    if (wheel) { bonus += wheel; notes.push(`WHEEL ${SUITS[card.suit].glyph} beats ${SUITS[state.intent.suit].glyph} +2`); }
  }
  return { bonus, notes };
}

// Play hero hand[index]. Returns true when the card was played.
export const MAX_PLAYS_PER_TURN = 3;

export function playCard(state, index) {
  if (state.phase !== 'player') return false;
  if ((state.playsThisTurn || 0) >= MAX_PLAYS_PER_TURN) {
    state.log = 'Three cards a turn is the law of the Gate — end the turn.';
    return false;
  }
  const card = state.hero.hand[index];
  if (!card || card.cost > state.hero.energy) return false;
  state.hero.hand.splice(index, 1);
  state.hero.energy -= card.cost;
  state.playsThisTurn = (state.playsThisTurn || 0) + 1;
  const { bonus, notes } = comboBonus(state, card);
  const power = card.power + bonus;
  state.comboText = notes.length ? `✦ COMBO — ${notes.join(' · ')} ✦` : '';
  if (notes.length) state.events.push({ kind: 'combo', amount: bonus, side: 'hero' });
  state.chain = state.lastPower > 0 && card.power > state.lastPower ? state.chain + 1 : 0;
  state.lastPower = card.power;
  state.turnSuits.push(card.suit);
  state.played.push({ card, side: 'hero', power });
  state.hero.discard.push(card);
  applyCard(state, state.hero, state.keeper, card, power, 'keeper');
  state.log = `${card.name} — ${describe(card, power)}`;
  checkEnd(state);
  return true;
}

// Burn a hand card for +1 energy: the sacrifice line. One burn per turn.
export function burnCard(state, index) {
  if (state.phase !== 'player' || state.burnedThisTurn) return false;
  const card = state.hero.hand[index];
  if (!card) return false;
  state.hero.hand.splice(index, 1);
  state.hero.discard.push(card);
  state.hero.energy += 1;
  state.burnedThisTurn = true;
  state.comboText = `🔥 SACRIFICE — ${card.name} burns for +1 energy`;
  state.log = `You burn ${card.name}. The current quickens.`;
  state.events.push({ kind: 'burn', amount: 1, side: 'hero' });
  return true;
}

export function applyCard(state, self, foe, card, power, foeSide) {
  if (card.kind === 'strike') dealDamage(state, foe, power, foeSide);
  else if (card.kind === 'guard') { self.shield += power; state.events.push({ kind: 'guard', amount: power, side: foeSide === 'keeper' ? 'hero' : 'keeper' }); }
  else if (card.kind === 'mend') { const n = heal(self, power); state.events.push({ kind: 'heal', amount: n, side: foeSide === 'keeper' ? 'hero' : 'keeper' }); }
  else if (card.kind === 'drain') { dealDamage(state, foe, power, foeSide); heal(self, 4); }
  else if (card.kind === 'surge') {
    self.energy += card.power;
    drawUpTo(state, self, Math.min(HAND_SIZE + 1, self.hand.length + 1));
    state.events.push({ kind: 'surge', amount: card.power, side: foeSide === 'keeper' ? 'hero' : 'keeper' });
  }
}

// How many cards in hand the hero can actually afford right now (UI hint).
export function affordableCount(state) {
  return state.hero.hand.filter((c) => c.cost <= state.hero.energy).length;
}

export function describe(card, power) {
  if (card.kind === 'strike') return `deals ${power} to the Keeper`;
  if (card.kind === 'guard') return `raises ${power} shield`;
  if (card.kind === 'mend') return `heals ${power} life`;
  if (card.kind === 'drain') return `drains ${power}, heals 4`;
  return `surges +${card.power} energy, draws a card`;
}

export function checkEnd(state) {
  if (state.keeper.hp <= 0 && state.phase !== 'win') {
    state.phase = 'win'; state.stars.hero += 1;
    state.log = 'The Sunken Gate opens. You win the duel!';
  } else if (state.hero.hp <= 0 && state.phase !== 'lose') {
    state.phase = 'lose'; state.stars.keeper += 1;
    state.log = 'The current takes you under…';
  }
}

// Start of the hero's turn: refill energy (growing to 5), draw up, clear combos.
export function beginHeroTurn(state) {
  state.phase = 'player';
  state.hero.shield = 0;
  state.hero.maxEnergy = Math.min(4, 2 + state.round);
  state.hero.energy = state.hero.maxEnergy;
  state.turnSuits = []; state.lastPower = 0; state.chain = 0;
  state.burnedThisTurn = false; state.playsThisTurn = 0;
  state.played = state.played.slice(-2);
  drawUpTo(state, state.hero, HAND_SIZE);
}

// Hand-built, stable states for screenshots (?shot=cover|duel|win|lose).
// Same renderer, same cards — only the deal is arranged.
export function demoState(shot) {
  const state = newGame(20261218);
  state.hero.hand = ['Pyre Wave', 'Moonpool Veil', 'Kindle', 'Arc Serpent', 'Sap Blessing'].map(cardByName);
  state.keeper.hand = ['Ember Lance', 'Bark Bulwark', 'Spark Needle', 'Riptide Cut', 'Gale Tithe'].map(cardByName);
  state.hero.hp = 19; state.keeper.hp = 17; state.keeper.maxHp = 26;
  state.hero.shield = 6; state.keeper.shield = 4;
  state.hero.energy = 3; state.hero.maxEnergy = 4;
  state.round = 3; state.stars = { hero: 1, keeper: 1 };
  state.intent = {
    kind: 'strike', amount: 9, suit: 'tide', cardName: 'Riptide Cut',
    label: 'STRIKE 9 ●', hint: 'Tide douses Ember — guard, or answer with Storm ✦ (+2 wheel).',
  };
  state.played = [{ card: cardByName('Ember Lance'), side: 'hero', power: 9 }];
  state.comboText = '✦ COMBO — RESONANCE +2 · ASCENT +1 ✦';
  state.log = 'Ember Lance — deals 9 to the Keeper. The Keeper readies Riptide Cut…';
  state.phase = shot === 'cover' ? 'title' : 'player';
  if (shot === 'win') {
    state.phase = 'win'; state.keeper.hp = 0; state.hero.hp = 14;
    state.stars = { hero: 2, keeper: 1 };
    state.log = 'The Sunken Gate opens. You win the duel!';
  }
  if (shot === 'lose') {
    state.phase = 'lose'; state.hero.hp = 0; state.keeper.hp = 11;
    state.stars = { hero: 1, keeper: 2 };
    state.log = 'The current takes you under…';
  }
  return state;
}
