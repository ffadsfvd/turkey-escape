// Plays the game with real keyboard input through the DevTools Protocol (Input.dispatchKeyEvent with
// held keyDown/keyUp), reading state back only to assert. It starts a run from the title, moves,
// flaps, dodges, pauses and resumes, then runs for the exit, and checks there are no console errors.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  const results = [];
  const ok = (label, pass, detail = '') => { results.push({ label, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`); };

  await session.navigate(`${BASE}/`, { settleMs: 900 });
  ok('title loads', (await session.evaluate('window.__game.phase')) === 'title');

  // Start a run from the title with Enter (fires the first menu button).
  await session.keyDown('Enter'); await session.keyUp('Enter');
  await sleep(500);
  const startState = await session.evaluate('JSON.stringify({phase: window.__game.phase, stage: window.__game.shot.current.stage.id, z: window.__game.shot.current.tc.state.z})');
  const started = JSON.parse(startState);
  ok('New run starts the farmyard', started.phase === 'playing' && started.stage === 'farmyard', startState);

  // Move north toward the exit by holding Up.
  const beforeZ = (await session.evaluate('window.__game.shot.current.tc.state.z'));
  await session.holdKey('ArrowUp', 1200);
  const afterZ = (await session.evaluate('window.__game.shot.current.tc.state.z'));
  ok('holding Up moves the turkey toward the exit', afterZ < beforeZ - 2, `z ${beforeZ.toFixed(1)} -> ${afterZ.toFixed(1)}`);

  // Flap.
  await session.keyDown('Space'); await session.keyUp('Space');
  await sleep(90);
  ok('Space makes the turkey flap', (await session.evaluate('window.__game.shot.current.tc.state.airborne')) === true);
  await sleep(900);

  // Dodge roll.
  await session.keyDown('KeyJ'); await session.keyUp('KeyJ');
  await sleep(90);
  ok('J triggers a dodge roll', (await session.evaluate('window.__game.shot.current.tc.state.dodging')) === true);
  await sleep(500);

  // Mouse aim: clicking throws a corn cob decoy (keyboard and mouse together).
  const cornBefore = await session.evaluate('window.__game.shot.current.tc.state.corn');
  await session.mouseClick(640, 300);
  await sleep(150);
  const cornAfter = await session.evaluate('window.__game.shot.current.tc.state.corn');
  ok('clicking throws a corn decoy', cornAfter === cornBefore - 1, `corn ${cornBefore} -> ${cornAfter}`);

  // Pause and resume.
  await session.keyDown('Escape'); await session.keyUp('Escape');
  await sleep(200);
  ok('Escape pauses', (await session.evaluate('window.__game.phase')) === 'paused');
  await session.keyDown('Escape'); await session.keyUp('Escape');
  await sleep(200);
  ok('Escape resumes', (await session.evaluate('window.__game.phase')) === 'playing');

  // Run for the exit: steer toward it and flap over fences, as a player would, until the run ends.
  const exit = JSON.parse(await session.evaluate('JSON.stringify(window.__game.shot.current.stage.exit)'));
  let phase = 'playing';
  for (let i = 0; i < 36 && phase === 'playing'; i += 1) {
    const st = JSON.parse(await session.evaluate('JSON.stringify({x: window.__game.shot.current.tc.state.x, z: window.__game.shot.current.tc.state.z})'));
    await session.keyUp('ArrowLeft'); await session.keyUp('ArrowRight');
    if (st.z > exit.z + 0.4) await session.keyDown('ArrowUp'); else await session.keyUp('ArrowUp');
    if (st.x < exit.x - 0.6) await session.keyDown('ArrowRight');
    else if (st.x > exit.x + 0.6) await session.keyDown('ArrowLeft');
    await session.keyDown('Space'); await session.keyUp('Space');
    await sleep(430);
    phase = await session.evaluate('window.__game.phase');
  }
  for (const code of ['ArrowUp', 'ArrowLeft', 'ArrowRight']) { try { await session.keyUp(code); } catch { /* up */ } }
  const endInfo = await session.evaluate('JSON.stringify({phase: window.__game.phase, z: window.__game.shot.current.tc.state.z, exitZ: window.__game.shot.current.stage.exit.z, escaped: !document.getElementById("end-screen").classList.contains("hidden")})');
  const parsed = JSON.parse(endInfo);
  const reached = parsed.phase === 'ending' || parsed.phase === 'end';
  ok('the turkey can run the stage to the exit', reached, endInfo);

  ok('no console errors during play', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 3).join(' | '));

  await session.close();
  server.kill();
  const failures = results.filter((r) => !r.pass).length;
  console.log(failures === 0 ? '\nAll play-test checks passed.' : `\n${failures} play-test checks failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
