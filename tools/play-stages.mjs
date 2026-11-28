// Plays every stage with real input to prove each is escapable and its hazards run without errors.
// It starts each stage through the test hook and steers the turkey to the exit (sprinting, flapping
// over fences and pots, dodge-rolling away from a pursuer that closes in, and jinking around props it
// wedges on). Each stage gets up to three attempts, as a person might, and must reach the exit in one.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function runStage(session, index) {
  await session.evaluate(`window.__game.shot.startStage(${index})`);
  await sleep(350);
  const stage = JSON.parse(await session.evaluate('JSON.stringify({id: window.__game.shot.current.stage.id, exit: window.__game.shot.current.stage.exit})'));
  let phase = 'playing';
  let prevX = null;
  let prevZ = null;
  let stuck = 0;
  let jink = 0;
  let jinkDir = 1;
  for (let i = 0; i < 80 && phase === 'playing'; i += 1) {
    const st = JSON.parse(await session.evaluate(`(() => { const c = window.__game.shot.current; const s = c.tc.state; const f = c.farmer.brain; const h = c.hound ? c.hound.brain : null; const fd = f.distance; const hd = h ? h.distance : 99; const near = Math.min(fd, hd); const t = (h && hd < fd) ? h : f; return JSON.stringify({x: s.x, z: s.z, stamina: s.stamina, near, tx: t.x, tz: t.z}); })()`));
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) await session.keyUp(k);
    const towardExitX = st.x < stage.exit.x - 0.5 ? 1 : st.x > stage.exit.x + 0.5 ? -1 : 0;
    const towardExitZ = st.z > stage.exit.z + 0.4 ? -1 : st.z < stage.exit.z - 0.4 ? 1 : 0; // -1 = ArrowUp
    if (prevX !== null) {
      const moved = Math.hypot(st.x - prevX, st.z - prevZ);
      if (moved < 0.5 && st.near > 2.5) stuck += 1; else stuck = 0;
      // Jink away from a wall; pick the side that also moves away from the nearest pursuer.
      if (stuck >= 2 && jink === 0) { jink = 3; jinkDir = st.x >= st.tx ? 1 : -1; stuck = 0; }
    }
    prevX = st.x; prevZ = st.z;
    if (st.near < 2.6) {
      // A pursuer is about to grab: dodge-roll (i-frames) and add an away-from-it sideways step,
      // but keep pushing toward the exit in z so a tight corridor still makes progress.
      await session.keyDown('KeyJ'); await session.keyUp('KeyJ');
      if (st.x >= st.tx) await session.keyDown('ArrowRight'); else await session.keyDown('ArrowLeft');
      if (towardExitZ === -1) await session.keyDown('ArrowUp'); else if (towardExitZ === 1) await session.keyDown('ArrowDown');
    } else if (jink > 0) {
      jink -= 1;
      if (jinkDir > 0) await session.keyDown('ArrowRight'); else await session.keyDown('ArrowLeft');
      if (towardExitZ === -1) await session.keyDown('ArrowUp');
    } else {
      if (towardExitZ === -1) await session.keyDown('ArrowUp'); else if (towardExitZ === 1) await session.keyDown('ArrowDown');
      if (towardExitX === 1) await session.keyDown('ArrowRight'); else if (towardExitX === -1) await session.keyDown('ArrowLeft');
    }
    if (st.stamina > 0.2) await session.keyDown('ShiftLeft'); else await session.keyUp('ShiftLeft');
    await session.keyDown('Space'); await session.keyUp('Space');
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
  for (let index = 0; index < 5; index += 1) {
    // A person may need a couple of tries on the harder stages; a stage passes if it escapes within
    // three attempts, and fails only if it is never escapable. This removes dumb-bot luck.
    let result = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      result = await runStage(session, index);
      if (result.escaped) break;
      await session.navigate(`${BASE}/`, { settleMs: 300 });
    }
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
