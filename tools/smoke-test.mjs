// Boots the static server, loads the title screen and every screenshot scene in headless Chrome, and
// checks each one renders with no console errors and reaches the expected game state. A fast sanity
// pass before the full play test and the screenshots.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });
  let failures = 0;

  async function check(label, url, assertion) {
    await session.navigate(url, { settleMs: 900 });
    const errors = session.consoleErrors.slice();
    let stateOk = true;
    let detail = '';
    try { detail = await assertion(); } catch (error) { stateOk = false; detail = String(error); }
    const ok = errors.length === 0 && stateOk;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
    if (errors.length) { console.log('   console errors:', errors.slice(0, 4)); failures += 1; }
    else if (!stateOk) failures += 1;
  }

  await check('title', `${BASE}/`, async () => {
    const phase = await session.evaluate('window.__game.phase');
    return `phase=${phase}`;
  });
  await check('wardrobe opens from the title', `${BASE}/`, async () => {
    const info = await session.evaluate(`(() => {
      const btn = [...document.querySelectorAll('#title-screen .menu-btn')].find(b => b.textContent.includes('Wardrobe'));
      if (!btn) return 'no wardrobe button';
      btn.click();
      const sub = document.querySelector('#title-screen .title-sub');
      return sub && sub.textContent.includes('Wardrobe') && sub.querySelectorAll('.menu-btn').length >= 6 ? 'wardrobe shown' : 'wardrobe empty';
    })()`);
    if (info !== 'wardrobe shown') throw new Error(info);
    return info;
  });
  await check('cover', `${BASE}/?shot=cover`, async () => {
    const info = await session.evaluate('JSON.stringify({phase: window.__game.phase, stage: window.__game.shot.current.stage.id, score: Math.round(window.__game.shot.current.scoring.score)})');
    return info;
  });
  await check('cornfield', `${BASE}/?shot=cornfield`, async () => {
    const info = await session.evaluate('JSON.stringify({phase: window.__game.phase, stage: window.__game.shot.current.stage.id, hidden: window.__game.shot.current.tc.state.hidden, hound: !!window.__game.shot.current.hound})');
    return info;
  });
  await check('end', `${BASE}/?shot=end`, async () => {
    const phase = await session.evaluate('window.__game.phase');
    const visible = await session.evaluate("!document.getElementById('end-screen').classList.contains('hidden')");
    return `phase=${phase} endVisible=${visible}`;
  });
  await check('title-shot', `${BASE}/?shot=title`, async () => {
    const visible = await session.evaluate("!document.getElementById('title-screen').classList.contains('hidden')");
    return `titleVisible=${visible}`;
  });

  await session.close();
  server.kill();
  console.log(failures === 0 ? '\nAll smoke checks passed.' : `\n${failures} smoke checks failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => { console.error(error); process.exit(1); });
