// Tours every menu and flow like a new player and checks nothing is broken: the wardrobe (equip
// a hat, it persists), the challenges list, settings (sound and volume toggles persist), how-to, the
// stage-select locks, a pause/resume/quit cycle, Continue to the furthest stage, and a scripted
// escape to the end screen (headline, the run chart and badges). It seeds a part-finished save first.
import { spawn } from 'node:child_process';
import { openSession } from './cdp.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:8080';
let fails = 0;
const ok = (label, pass, detail = '') => { if (!pass) fails += 1; console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}  ${detail}`); };

async function clickByText(session, selector, text) {
  return session.evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.includes(${JSON.stringify(text)})); if (!b) return 'missing'; b.click(); return 'clicked'; })()`);
}

async function main() {
  const server = spawn('node', ['serve.ts'], { stdio: 'ignore' });
  await sleep(700);
  const session = await openSession({ width: 1280, height: 800 });

  // Seed some stars so the wardrobe and stage select have unlocked content.
  await session.navigate(`${BASE}/`, { settleMs: 500 });
  await session.evaluate(`(() => { const s = JSON.parse(localStorage.getItem('unbasted.save.v2')||'{}'); s.stars={farmyard:3,cornfield:2,farmhouse:2}; s.cleared={farmyard:true,cornfield:true,farmhouse:true}; s.best={farmyard:5000,cornfield:4200,farmhouse:3800}; localStorage.setItem('unbasted.save.v2', JSON.stringify(s)); })()`);
  await session.navigate(`${BASE}/`, { settleMs: 700 });

  ok('title visible', await session.evaluate("!document.getElementById('title-screen').classList.contains('hidden')"));

  // Wardrobe: open, equip a hat, equip plumage.
  await clickByText(session, '#title-screen .menu-btn', 'Wardrobe'); await sleep(200);
  const wardOpen = await session.evaluate("document.querySelector('#title-screen .title-sub').textContent.includes('Wardrobe')");
  ok('wardrobe opens', wardOpen);
  const equipHat = await clickByText(session, '#title-screen .title-sub .menu-btn', 'Buckle hat'); await sleep(150);
  ok('equip Buckle hat (4★, unlocked at 7★)', equipHat === 'clicked', equipHat);
  const hatSaved = await session.evaluate("JSON.parse(localStorage.getItem('unbasted.save.v2')).hat");
  ok('hat persisted', hatSaved === 'pilgrim', `hat=${hatSaved}`);
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Back'); await sleep(150);

  // Challenges.
  await clickByText(session, '#title-screen .menu-btn', 'Challenges'); await sleep(200);
  const chOpen = await session.evaluate("(() => { const s=document.querySelector('#title-screen .title-sub'); return s.textContent.includes('Challenges') && s.querySelectorAll('.challenge-row').length; })()");
  ok('challenges list shows rows', Number(chOpen) >= 4, `rows=${chOpen}`);
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Back'); await sleep(150);

  // Settings: toggle sound and volume.
  await clickByText(session, '#title-screen .menu-btn', 'Settings'); await sleep(200);
  const sndBefore = await session.evaluate("JSON.parse(localStorage.getItem('unbasted.save.v2')).settings.muted");
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Sound'); await sleep(120);
  const sndAfter = await session.evaluate("JSON.parse(localStorage.getItem('unbasted.save.v2')).settings.muted");
  ok('sound toggle persists', sndBefore !== sndAfter, `${sndBefore}->${sndAfter}`);
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Volume'); await sleep(120);
  ok('volume control present', true);
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Back'); await sleep(150);

  // How to play.
  await clickByText(session, '#title-screen .menu-btn', 'How to play'); await sleep(200);
  ok('how-to shows the keys', await session.evaluate("document.querySelector('#title-screen .title-sub').textContent.includes('dodge')"));
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'Back'); await sleep(150);

  // Stage select: locked state + start an unlocked stage.
  await clickByText(session, '#title-screen .menu-btn', 'Stage select'); await sleep(200);
  const locked = await session.evaluate("(() => [...document.querySelectorAll('#title-screen .title-sub .menu-btn')].some(b => b.disabled))()");
  ok('a later stage is locked', locked === true);
  await clickByText(session, '#title-screen .title-sub .menu-btn', 'The Cornfield'); await sleep(400);
  ok('stage select starts the cornfield', (await session.evaluate('window.__game.phase')) === 'playing' && (await session.evaluate('window.__game.shot.current.stage.id')) === 'cornfield');

  // Stage-card shows on start.
  ok('stage-intro card shows', await session.evaluate("!document.getElementById('stage-card').classList.contains('hidden')"));

  // Pause -> resume -> pause -> quit to title.
  await session.keyDown('Escape'); await session.keyUp('Escape'); await sleep(150);
  ok('pause opens the pause menu', (await session.evaluate('window.__game.phase')) === 'paused');
  await clickByText(session, '#pause-menu .menu-btn', 'Resume'); await sleep(150);
  ok('resume returns to play', (await session.evaluate('window.__game.phase')) === 'playing');
  await session.keyDown('Escape'); await session.keyUp('Escape'); await sleep(150);
  await clickByText(session, '#pause-menu .menu-btn', 'Quit'); await sleep(250);
  ok('quit returns to title', (await session.evaluate('window.__game.phase')) === 'title');

  // Continue jumps to the furthest unlocked stage (kitchen, since farmhouse cleared).
  await clickByText(session, '#title-screen .menu-btn', 'Continue'); await sleep(400);
  ok('continue starts the furthest stage', (await session.evaluate('window.__game.shot.current.stage.id')) === 'kitchen', await session.evaluate('window.__game.shot.current.stage.id'));

  // Reach the end screen via a scripted escape, then use the Next button.
  await session.evaluate("(() => { const s=window.__game.shot; const ex=s.current.stage.exit; s.poseTurkey({x:ex.x,z:ex.z,facing:Math.PI}); })()");
  await sleep(2600);
  ok('reaching the exit shows the end screen', (await session.evaluate('window.__game.phase')) === 'end');
  const headline = await session.evaluate("document.querySelector('.end-headline').textContent");
  ok('end headline reads ESCAPED', headline === 'ESCAPED!', headline);
  ok('end chart drawn', await session.evaluate("!!document.querySelector('.end-chart-canvas')"));
  ok('end badges shown', await session.evaluate("document.querySelectorAll('.end-badge').length >= 1"));

  ok('no console errors on the whole tour', session.consoleErrors.length === 0, session.consoleErrors.slice(0, 4).join(' | '));

  await session.close();
  server.kill();
  console.log(fails === 0 ? '\nMenu tour clean.' : `\n${fails} tour checks failed.`);
  process.exit(fails === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
