// Rendering: the whole table is redrawn from state each frame of play.
// Cards are big DOM tiles so values, costs and suits read at thumbnail size.
import { SUITS, wheelSentence } from './cards.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function energyPips(who) {
  let pips = '';
  for (let i = 0; i < who.maxEnergy; i++) pips += i < who.energy ? '⬢' : '⬡';
  return pips;
}

function duelistPanel(who, icon) {
  const pct = Math.max(0, Math.round((who.hp / who.maxHp) * 100));
  return `
    <h2>${icon} ${esc(who.name)}</h2>
    <div class="sub">${esc(who.title)}</div>
    <div class="life">♥ ${who.hp}<small> / ${who.maxHp} LIFE</small></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="pips" title="energy">${energyPips(who)}
      ${who.shield ? `<span class="shield">🛡 ${who.shield}</span>` : ''}
    </div>`;
}

export function cardHtml(card, { mini = false, index = 0, affordable = true, tilt = 0 } = {}) {
  const suit = SUITS[card.suit];
  const verb = { strike: 'DAMAGE', guard: 'SHIELD', mend: 'HEAL', drain: 'DRAIN', surge: 'ENERGY' }[card.kind];
  return `
  <button type="button" class="card suit-${card.suit}${mini ? ' mini' : ''}${affordable ? '' : ' unaffordable'}"
    style="--i:${index};--tilt:${tilt}deg" data-index="${index}"
    aria-label="${esc(card.name)}, cost ${card.cost}, ${verb} ${card.power}">
    <span class="cost" title="energy cost">${card.cost}</span>
    ${mini ? '' : '<span class="burn" data-burn title="Burn for +1 energy">🔥</span>'}
    <div class="glyph">${suit.glyph}</div>
    <div class="name">${esc(card.name)}</div>
    <div class="kind">${suit.label} · ${verb}</div>
    <div class="power">${card.power}<small> ${verb}</small></div>
    <div class="text">${esc(card.text)}</div>
  </button>`;
}

function intentHtml(state) {
  const it = state.intent;
  if (!it) return '<div class="tag">KEEPER INTENT</div><div class="move">…</div>';
  return `
    <div class="tag">⚠ KEEPER INTENT — NEXT TURN</div>
    <div class="move">${esc(it.label)}</div>
    <div class="hint"><b>${esc(it.cardName)}</b> · ${esc(it.hint)}</div>`;
}

function overlayHtml(state) {
  if (state.phase === 'title') {
    return `<div class="sheet">
      <div class="suits"><span style="color:#ff7a2f">▲</span><span style="color:#2fb9ff">●</span><span style="color:#43d96b">◆</span><span style="color:#b678ff">✦</span></div>
      <h1><span class="tide-word">TIDE</span> &amp; <span class="ember-word">EMBER</span></h1>
      <p>Duel the Keeper of the Sunken Gate. Its next move is always shown —
      read the intent, then counter it with the four currents.</p>
      <div class="rules">
        <div class="rule"><b>▲●◆✦ THE WHEEL</b><span>Ember burns Grove, Grove grounds Storm, Storm shatters Tide, Tide douses Ember. Winning suit: +2.</span></div>
        <div class="rule"><b>✦ COMBOS</b><span>Same suit twice = Resonance +2. Rising powers = Ascent +1. Burn a card 🔥 for +1 energy.</span></div>
        <div class="rule"><b>♥ 26 vs 34 LIFE</b><span>Spend energy, play up to 3 cards, press END TURN. Break the sturdier Keeper first.</span></div>
      </div>
      <button class="big-btn" id="start-btn" type="button">⚔ BEGIN THE DUEL</button>
      <p title="${esc(wheelSentence())}">Mouse or keys 1–5 · Space ends turn · M mutes</p>
    </div>`;
  }
  if (state.phase === 'win') {
    return `<div class="sheet">
      <div class="trophy">🏆</div>
      <h1>VICTORY!</h1>
      <p>The Keeper bows and the Sunken Gate swings open, spilling gold light
      across the water. The four currents sing your name.</p>
      <div class="final-score">★ YOU ${state.stars.hero} — ${state.stars.keeper} KEEPER ★ · ROUND ${state.round}</div>
      <p>Life remaining: ♥ ${state.hero.hp} / ${state.hero.maxHp}</p>
      <button class="big-btn" id="again-btn" type="button">↻ DUEL AGAIN</button>
    </div>`;
  }
  if (state.phase === 'lose') {
    return `<div class="sheet">
      <div class="trophy">🌊</div>
      <h1>DEFEAT</h1>
      <p>The current closes over your head and the Gate stays shut — this time.
      The Keeper shuffles, patient as the tide.</p>
      <div class="final-score">★ YOU ${state.stars.hero} — ${state.stars.keeper} KEEPER ★ · ROUND ${state.round}</div>
      <p>Keeper life remaining: ♥ ${state.keeper.hp} / ${state.keeper.maxHp}</p>
      <button class="big-btn" id="again-btn" type="button">↻ TRY AGAIN</button>
    </div>`;
  }
  return '';
}

export function render(state) {
  $('hero-panel').innerHTML = duelistPanel(state.hero, '🧭');
  $('foe-panel').innerHTML = duelistPanel(state.keeper, '🗝');
  $('round-banner').textContent = `ROUND ${state.round} · ${state.phase === 'player' ? 'YOUR MOVE' : state.phase === 'keeper' ? 'KEEPER MOVES…' : 'DUEL OF FOUR CURRENTS'}`;
  $('score-banner').textContent = `★ YOU ${state.stars.hero} — ${state.stars.keeper} KEEPER ★`;
  $('foe-hand').innerHTML = state.keeper.hand
    .map((_, i) => `<div class="card-back" style="--tilt:${(i - 2) * 4}deg"></div>`).join('');
  $('intent-panel').innerHTML = intentHtml(state);
  $('played-zone').innerHTML = state.played.slice(-3)
    .map((p, i) => cardHtml(p.card, { mini: true, index: i, tilt: (i - 1) * 5 })).join('');
  $('combo-banner').textContent = state.comboText || '';
  $('log-line').textContent = state.log || '';
  $('hand').innerHTML = state.hero.hand
    .map((card, i) => cardHtml(card, { index: i, affordable: card.cost <= state.hero.energy && state.phase === 'player' }))
    .join('');
  $('end-turn').disabled = state.phase !== 'player';
  const overlay = $('overlay');
  overlay.innerHTML = overlayHtml(state);
  overlay.classList.toggle('show', ['title', 'win', 'lose'].includes(state.phase));
}

// Floating combat numbers over the arena, spawned from drained state events.
export function spawnFloaters(events) {
  const box = $('floaters');
  const styles = {
    hit: ['#ff6a4a', (n) => `-${n} ♥`],
    blocked: ['#9adcff', (n) => `🛡 ${n} BLOCKED`],
    guard: ['#9adcff', (n) => `+${n} 🛡`],
    heal: ['#7dff9a', (n) => `+${n} ♥`],
    surge: ['#ffe27a', (n) => `+${n} ⬢`],
    combo: ['#ffe27a', (n) => `COMBO +${n}`],
    burn: ['#ffb02f', () => '🔥 +1 ⬢'],
  };
  events.forEach((ev, i) => {
    const [colour, label] = styles[ev.kind] || ['#fff', (n) => `${n}`];
    const el = document.createElement('div');
    el.className = 'floater';
    el.textContent = label(ev.amount);
    el.style.color = colour;
    el.style.left = `${ev.side === 'keeper' ? 58 + i * 4 : 30 + i * 4}%`;
    el.style.top = `${ev.side === 'keeper' ? 8 : 52}%`;
    box.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  });
}
