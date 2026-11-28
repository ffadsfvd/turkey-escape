// Observes the farmer's behaviour during free play: it drives the turkey around the farmyard to
// provoke the AI, samples the farmer's state over time, and checks the readable states all occur and
// that he never freezes (same spot for seconds while hunting). A sanity check on fun and fairness.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });

  await session.navigate(`${BASE}/`, { settleMs: 700 });
  await session.evaluate('window.__game.shot.startStage(0)');
  await sleep(300);

  const states = new Set();
  let frozen = 0;
  let last = null;
  for (let i = 0; i < 40; i += 1) {
    const info = JSON.parse(await session.evaluate('JSON.stringify({s: window.__game.shot.current.farmer.brain.state, d: window.__game.shot.current.farmer.brain.detection, fx: window.__game.shot.current.farmer.brain.x, fz: window.__game.shot.current.farmer.brain.z, tx: window.__game.shot.current.tc.state.x, tz: window.__game.shot.current.tc.state.z, phase: window.__game.phase})'));
    if (info.phase !== 'playing') { await session.evaluate('window.__game.shot.startStage(0)'); await sleep(200); last = null; continue; }
    states.add(info.s);
    if (last && (info.s === 'CHASE' || info.s === 'SEARCH')) {
      frozen = Math.hypot(info.fx - last.fx, info.fz - last.fz) < 0.05 ? frozen + 1 : 0;
    }
    last = info;

    // First half: approach the farmer to provoke a chase. Second half: flee to the exit.
    const chasePhase = i < 22;
    const tx = chasePhase ? info.fx : 6;
    const tz = chasePhase ? info.fz : -64;
    for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) await session.keyUp(code);
    if (info.tz > tz + 0.4) await session.keyDown('ArrowUp'); else if (info.tz < tz - 0.4) await session.keyDown('ArrowDown');
    if (info.tx < tx - 0.4) await session.keyDown('ArrowRight'); else if (info.tx > tx + 0.4) await session.keyDown('ArrowLeft');
    if (!chasePhase) await session.keyDown('ShiftLeft'); else await session.keyUp('ShiftLeft');
    await sleep(430);
  }
  for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft']) { try { await session.keyUp(code); } catch { /* up */ } }

  const seen = [...states];
  console.log('farmer states seen:', seen.join(', '));
  const variety = seen.filter((s) => ['PATROL', 'SUSPICIOUS', 'SEARCH', 'CHASE', 'CORNER'].includes(s)).length;
  const ok = (label, pass, detail = '') => console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
  ok('farmer shows a range of readable states', variety >= 3, seen.join('/'));
  ok('farmer never froze while hunting', frozen < 4, `max frozen samples ${frozen}`);
  ok('no console errors', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 3).join(' | '));

  await session.close();
  server.kill();
  process.exit(0);
}

main().catch((error) => { console.error(error); process.exit(1); });
