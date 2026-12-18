// Hand-in program for Tide & Ember (best-card-game-20261218-0000).
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with the kit's buildDossier. Deterministic: sorted walks,
// no timestamps, so two runs write identical bytes.
import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeSorted(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let count = 0;
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) count += copyTreeSorted(src, dst);
    else { cpSync(src, dst); count += 1; }
  }
  return count;
}

for (const part of ['game', 'screenshots']) {
  rmSync(join(out, part), { recursive: true, force: true });
}
mkdirSync(out, { recursive: true });
const gameFiles = copyTreeSorted(join(here, 'game'), join(out, 'game'));
const shots = copyTreeSorted(join(here, 'screenshots'), join(out, 'screenshots'));

const dossier = buildDossier(out, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
if (shots < 3 || shots > 4) throw new Error(`expected 3-4 screenshots, found ${shots}`);
console.log(`tide-and-ember: ${gameFiles} game files, ${shots} screenshots, dossier ${dossier.length} bytes -> ${out}`);
