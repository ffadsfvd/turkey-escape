// Verifies the losing path: the CAUGHT end screen renders, and when the turkey runs into the farmer
// he grabs it and a life is lost (the same path that ends the run at zero lives).
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  const results = [];
  const ok = (label, pass, detail = '') => { results.push({ pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`); };

  await session.navigate(`${BASE}/`, { settleMs: 800 });

  // The CAUGHT end screen renders with the right headline and the "what happened" line.
  await session.evaluate(`window.__game.shot.endScreenSample({escaped:false, stageName:'The Farmyard', stageIndex:0, stageCount:2, score:1240, best:1240, isBest:true, stars:1, breakdown:[{label:'Goals cleared',value:300},{label:'Corn pecked',value:180},{label:'Close calls (x1)',value:140},{label:'Time bonus',value:0}], reason:'Grabbed by the barn, 40 m from the gap by the old oak.', hasNext:true})`);
  await sleep(200);
  const caught = JSON.parse(await session.evaluate(`JSON.stringify({visible: !document.getElementById('end-screen').classList.contains('hidden'), head: document.querySelector('.end-headline').textContent, reason: document.querySelector('.end-summary').textContent})`));
  ok('CAUGHT end screen renders', caught.visible && caught.head === 'CAUGHT!' && caught.reason.includes('Grabbed'), JSON.stringify(caught));

  // Live grab: run the turkey at the farmer until a life is lost.
  await session.navigate(`${BASE}/`, { settleMs: 500 });
  await session.evaluate('window.__game.shot.startStage(0)');
  await sleep(300);
  let lives = 3;
  let grabbed = false;
  for (let i = 0; i < 26 && !grabbed; i += 1) {
    const info = JSON.parse(await session.evaluate('JSON.stringify({fx: window.__game.shot.current.farmer.brain.x, fz: window.__game.shot.current.farmer.brain.z, tx: window.__game.shot.current.tc.state.x, tz: window.__game.shot.current.tc.state.z, lives: window.__game.shot.lives, phase: window.__game.phase})'));
    lives = info.lives;
    if (info.lives < 3 || info.phase !== 'playing') { grabbed = true; break; }
    await session.keyUp('ArrowUp'); await session.keyUp('ArrowDown'); await session.keyUp('ArrowLeft'); await session.keyUp('ArrowRight');
    if (info.tz > info.fz + 0.3) await session.keyDown('ArrowUp'); else if (info.tz < info.fz - 0.3) await session.keyDown('ArrowDown');
    if (info.tx < info.fx - 0.3) await session.keyDown('ArrowRight'); else if (info.tx > info.fx + 0.3) await session.keyDown('ArrowLeft');
    await sleep(380);
  }
  for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { try { await session.keyUp(code); } catch { /* up */ } }
  ok('the farmer grabs the turkey (a life is lost)', grabbed, `lives now ${lives}`);
  ok('no console errors', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 3).join(' | '));

  await session.close();
  server.kill();
  const failures = results.filter((r) => !r.pass).length;
  console.log(failures === 0 ? '\nCaught-path test passed.' : `\n${failures} caught checks failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
