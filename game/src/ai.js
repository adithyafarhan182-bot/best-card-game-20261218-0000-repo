// The Keeper: a readable opponent. Its next move is chosen openly at the
// start of your turn (the telegraphed intent) and then played exactly as shown,
// so every hand is a decision about countering a known threat.
import { SUITS } from './cards.js';
import { applyCard, checkEnd, drawUpTo, HAND_SIZE } from './state.js';

// Pick the Keeper's next card by simple, legible priorities:
// finish a weak hero, guard when hurt, heal when low, else hit hard.
export function chooseIntent(state) {
  const { keeper, hero } = state;
  const affordable = keeper.hand.filter((c) => c.cost <= keeper.energy + 2);
  const pool = affordable.length ? affordable : keeper.hand;
  const byKind = (kind) => pool.filter((c) => c.kind === kind)
    .sort((a, b) => b.power - a.power)[0];

  let card = null;
  const lethal = pool.filter((c) => (c.kind === 'strike' || c.kind === 'drain')
    && c.power >= hero.hp + hero.shield).sort((a, b) => a.power - b.power)[0];
  if (lethal) card = lethal;
  else if (keeper.hp <= 9 && byKind('mend')) card = byKind('mend');
  else if (keeper.hp <= 13 && hero.energy >= 3 && byKind('guard')) card = byKind('guard');
  else if (keeper.hp <= 11 && byKind('drain')) card = byKind('drain');
  else card = byKind('strike') || byKind('drain') || byKind('guard') || pool[0];

  const suit = SUITS[card.suit];
  const verb = { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', drain: 'DRAIN', surge: 'SURGE' }[card.kind];
  const hints = {
    strike: `${suit.label} incoming — raise shield, heal past it, or race it down.`,
    guard: 'It will shield up. Burst now, or set up a resonance for next turn.',
    mend: 'It means to heal. Push damage before the mend lands.',
    drain: 'It will drain you and heal itself. Shield blunts both halves.',
    surge: 'It is gathering energy. A big turn follows — guard early.',
  };
  return {
    kind: card.kind, amount: card.power, suit: card.suit, cardName: card.name,
    label: `${verb} ${card.power} ${suit.glyph}`, hint: hints[card.kind],
  };
}

// Danger rating of the shown intent, for the panel's wording and tests.
export function intentThreat(state) {
  const it = state.intent;
  if (!it) return 'none';
  if ((it.kind === 'strike' || it.kind === 'drain') && it.amount >= state.hero.hp + state.hero.shield) return 'lethal';
  if (it.kind === 'strike' && it.amount >= 9) return 'heavy';
  if (it.kind === 'mend' || it.kind === 'guard') return 'stalling';
  return 'steady';
}

// Execute the telegraphed intent exactly as promised, then set the next one.
export function keeperTurn(state) {
  const { keeper, hero } = state;
  keeper.shield = 0;
  keeper.maxEnergy = Math.min(5, 2 + state.round);
  keeper.energy = keeper.maxEnergy;
  const intent = state.intent || chooseIntent(state);
  const index = keeper.hand.findIndex((c) => c.name === intent.cardName);
  const card = index >= 0 ? keeper.hand.splice(index, 1)[0] : keeper.hand.shift();
  if (card) {
    keeper.discard.push(card);
    state.played.push({ card, side: 'keeper', power: card.power });
    applyCard(state, keeper, hero, card, card.power, 'hero');
    state.log = `The Keeper plays ${card.name} — exactly as foretold.`;
  }
  // A second, smaller card when energy remains: pressure you can still read
  // because it only ever follows the telegraphed main move.
  const spare = keeper.hand
    .filter((c) => c.cost <= keeper.energy - (card?.cost ?? 0) && c.kind === 'strike' && c.power <= 6)
    .sort((a, b) => b.power - a.power)[0];
  if (spare && hero.hp > 0) {
    keeper.hand.splice(keeper.hand.indexOf(spare), 1);
    keeper.discard.push(spare);
    state.played.push({ card: spare, side: 'keeper', power: spare.power });
    applyCard(state, keeper, hero, spare, spare.power, 'hero');
    state.log += ` Then ${spare.name} for ${spare.power}.`;
  }
  drawUpTo(state, keeper, HAND_SIZE);
  state.round += 1;
  checkEnd(state);
  if (state.phase !== 'win' && state.phase !== 'lose') {
    state.intent = chooseIntent(state);
  }
  return card;
}
