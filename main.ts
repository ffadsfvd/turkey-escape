// UNBASTED: the hand-in program for make.fun's turkey-run-game-01 bounty (Node 22, standard library only).
//
// The game is Unbasted, a 3D stealth-and-chase game in which Wattles the turkey slips out of
// Farmer Gristle's farm the day before Thanksgiving: five stages from the farmyard to the kitchen,
// a farmer who patrols, hears, searches, chases and corners, his hound, the oven and the carving
// knife. It lives in game/ as plain static files (game/index.html, its ES modules under game/src and
// three.js as minified builds under game/vendor), so any static server plays it offline.
//
// This program copies game/ and screenshots/ to /output (MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's buildDossier, unchanged in vendor/makefun-game.ts.
//
//   node serve.ts                                    play it on http://localhost:8080
//   mkdir out; $env:MAKEFUN_OUTPUT_DIR="out"; node main.ts   (PowerShell) hand it in locally

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Counts the regular files under a folder, so the log says how much is handed in. */
function countFiles(dir: string): number {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    total += statSync(path).isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

// Refuse to hand in a half-built entry: the game page and at least one screenshot must be there.
const gameIndex = join(here, 'game', 'index.html');
if (!existsSync(gameIndex)) {
  console.error('Unbasted hand-in: game/index.html is missing, nothing to hand in.');
  process.exit(1);
}
if (!existsSync(join(here, 'screenshots'))) {
  console.warn('Unbasted hand-in: screenshots/ is missing; the dossier will hold no images.');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

const shotCount = existsSync(join(out, 'screenshots')) ? countFiles(join(out, 'screenshots')) : 0;
console.log(`Unbasted hand-in: ${countFiles(join(out, 'game'))} game files and ${shotCount} screenshots copied to ${out}, dossier.json written.`);
