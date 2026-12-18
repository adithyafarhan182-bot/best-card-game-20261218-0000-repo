// Boot and input for Tide & Ember: mouse, keyboard, turn flow, demo shots.
import { newGame, demoState, playCard, burnCard, beginHeroTurn } from './state.js';
import { chooseIntent, keeperTurn } from './ai.js';
import { render, spawnFloaters } from './render.js';
import * as sfx from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? demoState(shot) : newGame();

function drainEvents() {
  const events = state.events.splice(0);
  if (events.length) spawnFloaters(events);
  for (const ev of events) {
    if (ev.kind === 'hit') sfx.sfxHit(ev.amount >= 9);
    else if (ev.kind === 'guard' || ev.kind === 'blocked') sfx.sfxGuard();
    else if (ev.kind === 'heal' || ev.kind === 'surge') sfx.sfxChime();
    else if (ev.kind === 'combo') sfx.sfxCombo();
    else if (ev.kind === 'burn') sfx.sfxBurn();
  }
  if (state.phase === 'win') sfx.sfxWin();
  if (state.phase === 'lose') sfx.sfxLose();
}

function update() {
  render(state);
  drainEvents();
  bindOverlayButtons();
}

function startDuel() {
  const stars = state.stars;
  state = newGame();
  state.stars = stars;
  state.intent = chooseIntent(state);
  beginHeroTurn(state);
  state.log = 'Your move. The Keeper has shown its intent — counter it.';
  sfx.sfxDeal();
  sfx.sfxTurn();
  update();
}

function tryPlay(index) {
  if (state.phase !== 'player') return;
  const card = state.hero.hand[index];
  if (!card) return;
  if (card.cost > state.hero.energy) {
    state.log = `Not enough energy for ${card.name} (cost ${card.cost}). Burn a card 🔥 or end the turn.`;
    update();
    return;
  }
  sfx.sfxPlay();
  playCard(state, index);
  update();
}

function tryBurn(index) {
  if (burnCard(state, index)) update();
  else if (state.phase === 'player') {
    state.log = 'Only one sacrifice per turn — the flame needs rest.';
    update();
  }
}

function endTurn() {
  if (state.phase !== 'player') return;
  state.phase = 'keeper';
  state.comboText = '';
  state.log = 'The Keeper moves, exactly as foretold…';
  sfx.sfxTurn();
  update();
  setTimeout(() => {
    keeperTurn(state);
    if (state.phase !== 'win' && state.phase !== 'lose') {
      beginHeroTurn(state);
      state.log += ' Your move — new intent shown above.';
    }
    update();
  }, 950);
}

function bindOverlayButtons() {
  document.getElementById('start-btn')?.addEventListener('click', startDuel);
  document.getElementById('again-btn')?.addEventListener('click', startDuel);
}

document.getElementById('hand').addEventListener('click', (event) => {
  const burn = event.target.closest('[data-burn]');
  const cardEl = event.target.closest('.card');
  if (!cardEl) return;
  const index = Number(cardEl.dataset.index);
  if (burn) { event.stopPropagation(); tryBurn(index); }
  else tryPlay(index);
});
document.getElementById('end-turn').addEventListener('click', endTurn);
document.getElementById('mute').addEventListener('click', (event) => {
  sfx.setMuted(!sfx.isMuted());
  event.currentTarget.textContent = sfx.isMuted() ? '♪ SOUND OFF' : '♪ SOUND ON';
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startDuel(); return; }
  if ((state.phase === 'win' || state.phase === 'lose') && (key === 'r' || key === 'enter')) { startDuel(); return; }
  if (key >= '1' && key <= '6') tryPlay(Number(key) - 1);
  else if (key === ' ' || key === 'enter') { event.preventDefault(); endTurn(); }
  else if (key === 'm') document.getElementById('mute').click();
});

// Exposed for local play-testing in the console; harmless in the shipped game.
window.tideAndEmber = { get state() { return state; }, startDuel, tryPlay, endTurn };

update();
