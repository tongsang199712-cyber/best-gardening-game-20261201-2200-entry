// Boot and the one loop: the garden advances in fixed steps, input turns
// clicks on the renderer's hit boxes into garden actions, and the renderer
// paints what is there. Screens: title, play, and the year-end summary.
//
// ?seed=N fixes the year's weather. ?shot=start|play|rain|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGarden, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './garden.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { arrangeDemoGarden, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const sound = createSound();

let garden = createGarden(createRandom(seed));
arrangeDemoGarden(garden.state);

// A read handle for play-tests and debugging (the self-test drives the real
// game through it); it changes nothing about how the game plays.
Object.defineProperty(window, '__garden', { get: () => garden });

function announce(message) {
  status.textContent = message;
}

function startYear() {
  const fresh = createGarden(createRandom(Math.floor(Math.random() * 4294967296)));
  fresh.state.screen = SCREEN_PLAY;
  garden = fresh;
  announce('A new year in Sunpatch Garden. Plant your first seeds.');
}

function applyHit(hit) {
  const state = garden.state;
  if (!hit) return;
  sound.unlock();
  if (hit.act === 'start') { startYear(); sound.day(); return; }
  if (state.screen !== SCREEN_PLAY) return;
  if (hit.act === 'tool') { state.tool = hit.arg; return; }
  if (hit.act === 'seed') { state.seedId = hit.arg; state.tool = 'seed'; sound.buy(); return; }
  if (hit.act === 'buy') { if (garden.buySeed(hit.arg)) sound.buy(); else sound.deny(); return; }
  if (hit.act === 'sell') { if (garden.sellAll()) sound.sell(); else sound.deny(); return; }
  if (hit.act === 'endday') { if (garden.endDay()) sound.day(); return; }
  if (hit.act === 'plot') {
    const index = hit.arg;
    if (state.tool === 'can') { garden.water(index); sound.water(); }
    else if (state.tool === 'seed') { if (garden.plant(index)) sound.plant(); else sound.deny(); }
    else if (state.tool === 'basket') { if (garden.harvest(index)) sound.harvest(); else sound.deny(); }
  }
}

function runShot(name) {
  stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, garden);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    move(x, y, inside) {
      garden.state.mouse = { x, y, inside };
    },
    click(x, y) {
      applyHit(input.hitAt(renderer.hits, x, y));
    },
    tool(id) {
      if (garden.state.screen === SCREEN_PLAY) garden.state.tool = id;
    },
    confirm() {
      const state = garden.state;
      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_END) { sound.unlock(); startYear(); sound.day(); }
      else if (garden.endDay()) sound.day();
    },
  });

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    while (accumulator >= VIEW.step) {
      garden.tick(VIEW.step);
      accumulator -= VIEW.step;
    }
    renderer.draw(garden.state, garden);
  }
  announce('Sunpatch Garden. Click Start the year, or press Enter.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
