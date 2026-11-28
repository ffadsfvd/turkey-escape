// Plays every stage with real input to prove each is escapable and its hazards run without errors.
// It starts each stage through the test hook, steers the turkey to the exit (flapping over fences and
// pots), and checks it reaches the exit and logs no console errors.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function runStage(session, index) {
  await session.evaluate(`window.__game.shot.startStage(${index})`);
  await sleep(350);
  const stage = JSON.parse(await session.evaluate('JSON.stringify({id: window.__game.shot.current.stage.id, exit: window.__game.shot.current.stage.exit})'));
  let phase = 'playing';
  for (let i = 0; i < 55 && phase === 'playing'; i += 1) {
    const st = JSON.parse(await session.evaluate(`(() => { const c = window.__game.shot.current; const s = c.tc.state; const fd = c.farmer.brain.distance; const hd = c.hound ? c.hound.brain.distance : 99; return JSON.stringify({x: s.x, z: s.z, stamina: s.stamina, near: Math.min(fd, hd)}); })()`));
    await session.keyUp('ArrowLeft'); await session.keyUp('ArrowRight'); await session.keyUp('ArrowUp'); await session.keyUp('ArrowDown');
    if (st.z > stage.exit.z + 0.4) await session.keyDown('ArrowUp'); else if (st.z < stage.exit.z - 0.4) await session.keyDown('ArrowDown');
    if (st.x < stage.exit.x - 0.5) await session.keyDown('ArrowRight');
    else if (st.x > stage.exit.x + 0.5) await session.keyDown('ArrowLeft');
    if (st.stamina > 0.25) await session.keyDown('ShiftLeft'); else await session.keyUp('ShiftLeft');
    await session.keyDown('Space'); await session.keyUp('Space');
    if (st.near < 2.8) { await session.keyDown('KeyJ'); await session.keyUp('KeyJ'); }
    await sleep(380);
    phase = await session.evaluate('window.__game.phase');
  }
  for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft']) { try { await session.keyUp(code); } catch { /* up */ } }
  let score = 0; let stars = 0; let escaped = false;
  try {
    const sc = JSON.parse(await session.evaluate(`(() => { const s = window.__game.shot.current.scoring; return JSON.stringify({score: Math.round(s.score), stars: s.stars(), escaped: s.goals.find(g => g.main).done}); })()`));
    score = sc.score; stars = sc.stars; escaped = sc.escaped;
  } catch { /* torn down */ }
  return { id: stage.id, phase, score, stars, escaped };
}

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  const results = [];
  const ok = (label, pass, detail = '') => { results.push({ pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`); };

  await session.navigate(`${BASE}/`, { settleMs: 800 });
  for (let index = 0; index < 4; index += 1) {
    const result = await runStage(session, index);
    ok(`stage ${index} (${result.id}) ESCAPED`, result.escaped, `escaped=${result.escaped} phase=${result.phase} score=${result.score} stars=${result.stars}`);
    await session.navigate(`${BASE}/`, { settleMs: 400 });
  }
  ok('no console errors across all stages', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 3).join(' | '));

  await session.close();
  server.kill();
  const failures = results.filter((r) => !r.pass).length;
  console.log(failures === 0 ? '\nAll stages escaped with real input.' : `\n${failures} stage checks failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
