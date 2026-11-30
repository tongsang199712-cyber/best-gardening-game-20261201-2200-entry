// Sunpatch Garden self-test: drives the real game in headless Chromium over
// CDP (Node stdlib only), plays a full loop with real mouse and key events —
// buy, plant, water, grow, harvest, sell, run the year out, restart — and
// captures the four entry screenshots from the staged ?shot= scenes.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { connect } from 'node:net';
import { readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const ENTRY = new URL('.', import.meta.url).pathname;
const SHELL = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const HTTP_PORT = 8141;
const CDP_PORT = 9231;
const SHOTS = `${ENTRY}screenshots/`;

const results = { checks: [], errors: [] };
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, detail: detail ?? '' });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) results.errors.push(name);
}

// ---------- minimal WebSocket client ----------
class Ws {
  constructor(url) {
    const m = url.match(/^ws:\/\/([^:/]+):(\d+)(\/.*)$/);
    this.host = m[1];
    this.port = Number(m[2]);
    this.path = m[3];
    this.buf = Buffer.alloc(0);
    this.pending = new Map();
    this.nextId = 1;
    this.events = [];
  }
  connect() {
    return new Promise((resolve, reject) => {
      const key = randomBytes(16).toString('base64');
      this.sock = connect(this.port, this.host, () => {
        this.sock.write(
          `GET ${this.path} HTTP/1.1\r\nHost: ${this.host}:${this.port}\r\n`
          + `Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
      });
      let upgraded = false;
      this.sock.on('data', (chunk) => {
        if (!upgraded) {
          const idx = chunk.indexOf('\r\n\r\n');
          if (idx === -1) return;
          upgraded = true;
          resolve();
          chunk = chunk.slice(idx + 4);
          if (chunk.length === 0) return;
        }
        this.buf = Buffer.concat([this.buf, chunk]);
        this.drain();
      });
      this.sock.on('error', reject);
    });
  }
  drain() {
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.slice(off, off + len);
      this.buf = this.buf.slice(off + len);
      if ((b0 & 0x0f) === 1) {
        try {
          const msg = JSON.parse(payload.toString('utf8'));
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            resolve(msg);
          } else if (msg.method) this.events.push(msg);
        } catch { /* ignore non-JSON frames */ }
      }
    }
  }
  send(method, params = {}) {
    const id = this.nextId++;
    const data = Buffer.from(JSON.stringify({ id, method, params }), 'utf8');
    const mask = randomBytes(4);
    let header;
    if (data.length < 126) header = Buffer.from([0x81, 0x80 | data.length]);
    else if (data.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(data.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), 2);
    }
    const masked = Buffer.from(data);
    for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error(`CDP timeout ${method}`)); }
      }, 30000);
    });
  }
  close() { try { this.sock.destroy(); } catch { /* already gone */ } }
}

// ---------- helpers ----------
let ws;
async function evalJs(expression) {
  const r = await ws.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(`page JS error: ${JSON.stringify(r.result.exceptionDetails).slice(0, 300)}`);
  return r.result?.result?.value;
}
async function nav(url) {
  await ws.send('Page.navigate', { url });
  await sleep(900);
}
async function key(code, keyName) {
  await ws.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName ?? code, windowsVirtualKeyCode: 0 });
  await ws.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName ?? code });
  await sleep(120);
}
async function click(x, y) {
  await ws.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await sleep(60);
  await ws.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await ws.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(160);
}
async function state() {
  return evalJs(`(() => { const s = window.__garden.state; return {
    screen: s.screen, day: s.day, coins: s.coins, earned: s.earned, tool: s.tool, seedId: s.seedId,
    plot0: s.plots[0].cropId, growth0: s.plots[0].growth, moist0: Math.round(s.plots[0].moisture),
    seeds: { ...s.seeds }, basket: { ...s.basket }, stats: { ...s.stats } }; })()`);
}
async function canvasVaried() {
  return evalJs(`(() => {
    const c = document.getElementById('game');
    const x = c.getContext('2d');
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4013) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    return seen.size; })()`);
}

// ---------- run ----------
let server;
let chrome;
try {
  server = spawn('node', ['serve.ts', '--port', String(HTTP_PORT)], { cwd: ENTRY, stdio: 'pipe' });
  await sleep(1200);
  chrome = spawn(SHELL, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', '--mute-audio',
    `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,800', 'about:blank',
  ], { stdio: 'pipe' });
  let target = null;
  for (let i = 0; i < 30 && !target; i++) {
    await sleep(500);
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json();
      target = list.find((t) => t.type === 'page');
    } catch { /* not up yet */ }
  }
  check('headless chrome target found', !!target);
  if (!target) throw new Error('no CDP target');
  ws = new Ws(target.webSocketDebuggerUrl);
  await ws.connect();
  await ws.send('Page.enable');
  await ws.send('Runtime.enable');
  await ws.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  // 1. Title screen renders, no errors.
  await nav(`http://127.0.0.1:${HTTP_PORT}/index.html?seed=7`);
  await sleep(1000);
  let st = await state();
  check('title screen shows', st && st.screen === 'title', JSON.stringify(st?.screen));
  check('title canvas is drawn', (await canvasVaried()) > 40);
  check('no page errors on load', !ws.events.some((e) => e.method === 'Runtime.exceptionThrown'),
    ws.events.filter((e) => e.method === 'Runtime.exceptionThrown').slice(0, 1).map((e) => JSON.stringify(e.params).slice(0, 200)).join(''));

  // 2. Start the year.
  await click(640, 529);
  st = await state();
  check('start button opens play', st.screen === 'play' && st.day === 0, `screen=${st.screen} day=${st.day} coins=${st.coins}`);

  // 3. Buy a carrot seed (card 2, BUY button at ~(140, 466)).
  const beforeBuy = st;
  await click(140, 466);
  st = await state();
  check('buy seed works', st.seeds.carrot === beforeBuy.seeds.carrot + 1 && st.coins === beforeBuy.coins - 6,
    `carrot seeds ${beforeBuy.seeds.carrot}->${st.seeds.carrot}, coins ${beforeBuy.coins}->${st.coins}`);

  // 4. Plant radish in bed 0 (seed tool is selected after buying; reselect radish card first).
  await click(60, 340); // radish card (selects seed + tool)
  st = await state();
  check('radish card selects seed tool', st.seedId === 'radish' && st.tool === 'seed', `seed=${st.seedId} tool=${st.tool}`);
  await click(307, 182); // bed 0 centre
  st = await state();
  check('planting works', st.plot0 === 'radish' && st.seeds.radish === 2, `plot0=${st.plot0} radish seeds=${st.seeds.radish}`);

  // 5. Water bed 0 with the can (key 1).
  await key('Digit1', '1');
  await click(307, 182);
  st = await state();
  check('watering raises moisture', st.moist0 >= 95, `moisture=${st.moist0}`);

  // 6. Two days pass; the radish (2 days) is mature.
  await click(1182, 29);
  await click(1182, 29);
  st = await state();
  check('two days pass', st.day === 2, `day=${st.day}`);
  check('radish matured', st.growth0 === 2, `growth=${st.growth0}`);

  // 7. Harvest with the basket (key 3), then sell all.
  await key('Digit3', '3');
  await click(307, 182);
  st = await state();
  check('harvest fills basket', st.basket.radish === 2 && st.plot0 === null, `basket.radish=${st.basket.radish} plot0=${st.plot0}`);
  const coinsBeforeSell = st.coins;
  await click(1178, 392); // Sell all
  st = await state();
  check('selling pays coins', st.coins > coinsBeforeSell && st.basket.radish === 0, `coins ${coinsBeforeSell}->${st.coins}`);

  // 8. Run the year out: End Day until the summary screen.
  for (let i = 0; i < 20; i++) {
    st = await state();
    if (st.screen === 'end') break;
    await click(1182, 29);
  }
  st = await state();
  check('year ends on summary screen', st.screen === 'end' && st.day === 18, `screen=${st.screen} day=${st.day}`);

  // 9. Restart from the summary.
  await click(640, 619);
  st = await state();
  check('restart begins a new year', st.screen === 'play' && st.day === 0, `screen=${st.screen} day=${st.day}`);
  check('no page errors during play', !ws.events.some((e) => e.method === 'Runtime.exceptionThrown'));

  // 10. Entry screenshots from the staged scenes.
  const scenes = JSON.parse(readFileSync(`${ENTRY}shots.json`, 'utf8'));
  const shotList = scenes;
  check('shots.json lists the four scenes', !!scenes && scenes.length === 4);
  for (const s of shotList) {
    await nav(`http://127.0.0.1:${HTTP_PORT}/index.html${s.query}`);
    let ready = false;
    for (let i = 0; i < 20 && !ready; i++) {
      await sleep(300);
      ready = await evalJs('window.__shotReady === true');
    }
    check(`scene ${s.name} ready`, ready);
    const r = await ws.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const data = Buffer.from(r.result.data, 'base64');
    writeFileSync(`${SHOTS}${s.name}`, data);
    console.log(`shot ${s.name}: ${data.length} bytes`);
    check(`screenshot ${s.name} within 256 KiB`, data.length <= 262144, `${data.length} bytes`);
  }
} catch (err) {
  check('selftest completed without crash', false, String(err).slice(0, 300));
} finally {
  try { ws?.close(); } catch { /* noop */ }
  try { chrome?.kill(); } catch { /* noop */ }
  try { server?.kill(); } catch { /* noop */ }
}
console.log(`\n${results.checks.filter((c) => c.ok).length}/${results.checks.length} checks passed`);
if (results.errors.length) { console.log('FAILED:', results.errors.join('; ')); process.exit(1); }
