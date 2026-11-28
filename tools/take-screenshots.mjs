// Takes the four entry screenshots through the Chrome DevTools Protocol: it serves game/, opens each
// scene from shots.json by its URL query, renders at a smaller CSS viewport with a higher device
// scale factor so the HUD text stays crisp in a 1280x800 image, and saves a JPEG under screenshots/
// at or below the gate's size limit. Run: node tools/take-screenshots.mjs
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';
const MAX_BYTES = 228 * 1024;

// Per-shot CSS viewport: HUD-heavy scenes render smaller at 1.25x for sharper text; all end 1280x800.
const SIZING = {
  'cover': { cssWidth: 1024, cssHeight: 640, deviceScaleFactor: 1.25, settleMs: 650 },
  'stealth': { cssWidth: 1024, cssHeight: 640, deviceScaleFactor: 1.25, settleMs: 650 },
  'cornfield': { cssWidth: 1024, cssHeight: 640, deviceScaleFactor: 1.25, settleMs: 650 },
  'end': { cssWidth: 1280, cssHeight: 800, deviceScaleFactor: 1, settleMs: 650 },
  'caught': { cssWidth: 1280, cssHeight: 800, deviceScaleFactor: 1, settleMs: 650 },
  'title': { cssWidth: 1280, cssHeight: 800, deviceScaleFactor: 1, settleMs: 900 },
};

function shotKey(query) {
  return new URLSearchParams(query).get('shot');
}

async function main() {
  mkdirSync('screenshots', { recursive: true });
  // Optional filter: `node tools/take-screenshots.mjs title` retakes only the shots whose name matches.
  const only = process.argv[2];
  const shots = JSON.parse(readFileSync('shots.json', 'utf8')).filter((shot) => !only || shot.name.includes(only));
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  let problems = 0;

  for (const shot of shots) {
    const key = shotKey(shot.query);
    const sizing = SIZING[key] ?? { cssWidth: 1280, cssHeight: 800, deviceScaleFactor: 1, settleMs: 700 };
    await session.navigate(`${BASE}/${shot.query}`, sizing);
    await sleep(200);
    const path = `screenshots/${shot.name}`;
    let quality = 88;
    let bytes = Infinity;
    for (let attempt = 0; attempt < 6 && bytes > MAX_BYTES; attempt += 1) {
      await session.screenshot(path, { quality });
      bytes = statSync(path).size;
      if (bytes > MAX_BYTES) quality -= 8;
    }
    const errors = session.consoleErrors.length;
    console.log(`${shot.name}  ${(bytes / 1024).toFixed(1)} KiB  q=${quality}  ${errors ? `ERRORS:${errors}` : 'clean'}`);
    if (bytes > MAX_BYTES || errors) problems += 1;
  }

  await session.close();
  server.kill();
  console.log(problems ? `\n${problems} shots have problems.` : '\nAll shots captured within limits.');
  process.exit(problems ? 1 : 0);
}

main().catch((error) => { console.error(error); process.exit(1); });
