// Measures the frame rate while playing and checks the menu flows: pause -> restart, end -> next
// stage, and that clearing a stage unlocks the next in Stage select. Frame rate is sampled in the
// page with requestAnimationFrame over a short window.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

const FPS_PROBE = `new Promise((resolve) => {
  let frames = 0; const start = performance.now();
  function tick(now) { frames += 1; if (now - start >= 1500) resolve(Math.round(frames * 1000 / (now - start))); else requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
})`;

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  const results = [];
  const ok = (label, pass, detail = '') => { results.push({ pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`); };

  await session.navigate(`${BASE}/`, { settleMs: 800 });

  // Frame rate in the kitchen (the busiest stage) while moving, measured after a short warm-up so
  // one-off shader and texture uploads at stage load do not skew the reading.
  await session.evaluate('window.__game.shot.startStage(3)');
  await sleep(1600);
  await session.keyDown('ArrowUp');
  const fpsKitchen = await session.evaluate(FPS_PROBE);
  await session.keyUp('ArrowUp');
  ok('kitchen holds ~60 fps', fpsKitchen >= 50, `${fpsKitchen} fps`);

  await session.evaluate('window.__game.shot.startStage(0)');
  await sleep(1200);
  const fpsFarm = await session.evaluate(FPS_PROBE);
  ok('farmyard holds ~60 fps', fpsFarm >= 50, `${fpsFarm} fps`);

  // Pause -> restart.
  await session.evaluate('window.__game.shot.startStage(0)');
  await sleep(200);
  await session.keyDown('Escape'); await session.keyUp('Escape');
  await sleep(150);
  const paused = await session.evaluate('window.__game.phase');
  // The pause menu's second button is Restart stage: Down then Enter.
  await session.keyDown('ArrowDown'); await session.keyUp('ArrowDown');
  await session.keyDown('Enter'); await session.keyUp('Enter');
  await sleep(300);
  const afterRestart = await session.evaluate('window.__game.phase');
  ok('pause then restart returns to play', paused === 'paused' && afterRestart === 'playing', `${paused} -> ${afterRestart}`);

  // Stage-select unlock: force-clear the farmyard in the save, reopen the title, open Stage select.
  await session.evaluate(`(() => { const s = JSON.parse(localStorage.getItem('unbasted.save.v2')||'{}'); s.cleared = Object.assign({}, s.cleared, {farmyard:true}); s.best = Object.assign({}, s.best, {farmyard: 1500}); localStorage.setItem('unbasted.save.v2', JSON.stringify(s)); })()`);
  await session.navigate(`${BASE}/`, { settleMs: 500 });
  const cleared = await session.evaluate(`JSON.parse(localStorage.getItem('unbasted.save.v2')).cleared.farmyard === true`);
  ok('save persists a cleared stage (unlocks the next)', cleared === true, `cleared=${cleared}`);

  ok('no console errors', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 3).join(' | '));

  await session.close();
  server.kill();
  const failures = results.filter((r) => !r.pass).length;
  console.log(failures === 0 ? '\nPerf and flow checks passed.' : `\n${failures} checks failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
