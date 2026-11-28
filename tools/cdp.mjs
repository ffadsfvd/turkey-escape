// A tiny Chrome DevTools Protocol client for testing and screenshots, using only Node's standard
// library and the global WebSocket (Node 22+). It launches headless Chrome with the GPU/ANGLE
// backend, connects to the page target, and offers evaluate, screenshot and held-key input, while
// collecting console errors and page exceptions. Not a general CDP library, just what the tests need.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME_PATHS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe') : null,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function findChrome() {
  for (const path of CHROME_PATHS) if (existsSync(path)) return path;
  throw new Error('Chrome not found in the usual places.');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url) {
  const response = await fetch(url);
  return response.json();
}

export async function openSession({ port = 9222, width = 1280, height = 800 } = {}) {
  const chrome = findChrome();
  const userDataDir = mkdtempSync(join(tmpdir(), 'unbasted-cdp-'));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    '--use-angle=d3d11',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--mute-audio',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    'about:blank',
  ];
  const proc = spawn(chrome, args, { stdio: 'ignore' });

  let target = null;
  for (let attempt = 0; attempt < 50 && !target; attempt += 1) {
    await sleep(120);
    try {
      const list = await fetchJson(`http://127.0.0.1:${port}/json`);
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    } catch { /* chrome not ready yet */ }
  }
  if (!target) { proc.kill(); throw new Error('No Chrome page target appeared.'); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const consoleLogs = [];

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled') {
      const text = message.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      consoleLogs.push(`[${message.params.type}] ${text}`);
      if (message.params.type === 'error') consoleErrors.push(text);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      consoleErrors.push(d.exception?.description ?? d.text ?? 'exception');
    }
  };

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');

  async function navigate(url, { settleMs = 600, cssWidth, cssHeight, deviceScaleFactor = 1 } = {}) {
    if (cssWidth && cssHeight) {
      await send('Emulation.setDeviceMetricsOverride', { width: cssWidth, height: cssHeight, deviceScaleFactor, mobile: false });
    }
    consoleErrors.length = 0;
    await send('Page.navigate', { url });
    await sleep(settleMs);
  }

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'eval error');
    return result.result.value;
  }

  async function screenshot(path, { quality = 85 } = {}) {
    const result = await send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false });
    writeFileSync(path, Buffer.from(result.data, 'base64'));
    return path;
  }

  function vkCode(code) {
    const map = {
      ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39,
      Space: 32, Enter: 13, Escape: 27, ShiftLeft: 16,
      KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyQ: 81, KeyJ: 74, KeyP: 80,
    };
    return map[code] ?? 0;
  }
  function keyText(code) {
    const map = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyE: 'e', KeyQ: 'q', KeyJ: 'j', KeyP: 'p', Space: ' ', Enter: '\r' };
    return map[code];
  }

  async function keyDown(code) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', windowsVirtualKeyCode: vkCode(code), code, key: keyName(code), text: keyText(code) });
  }
  async function keyUp(code) {
    await send('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: vkCode(code), code, key: keyName(code) });
  }
  function keyName(code) {
    const map = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', Space: ' ', Enter: 'Enter', Escape: 'Escape', ShiftLeft: 'Shift', KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyE: 'e', KeyQ: 'q', KeyJ: 'j', KeyP: 'p' };
    return map[code] ?? code;
  }

  /** Holds a key down for a span, then releases it. */
  async function holdKey(code, ms) {
    await keyDown(code);
    await sleep(ms);
    await keyUp(code);
  }

  async function mouseClick(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function close() {
    try { ws.close(); } catch { /* already closed */ }
    proc.kill();
    await sleep(150);
    try { rmSync(userDataDir, { recursive: true, force: true }); } catch { /* temp dir busy */ }
  }

  return { send, navigate, evaluate, screenshot, keyDown, keyUp, holdKey, mouseClick, sleep, consoleErrors, consoleLogs, close };
}
