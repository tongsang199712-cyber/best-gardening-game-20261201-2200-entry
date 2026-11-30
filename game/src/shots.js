// The screenshot scenes behind ?shot=start|play|rain|end. Each one arranges a
// real garden through the game's own rules and fields — the same state a
// player reaches by playing — so the frame is honest, and the same seed
// always stages the same frame.
import { CROPS } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './garden.js';
import { plotRect } from './render.js';

function setPlot(state, index, cropId, growth, moisture, regrowsLeft = 0) {
  const plot = state.plots[index];
  plot.cropId = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.regrowsLeft = regrowsLeft;
}

/** A lush, lived-in garden used behind the title and year-end screens. */
export function arrangeDemoGarden(state) {
  setPlot(state, 0, 'tomato', 4, 78, 1);
  setPlot(state, 1, 'carrot', 3, 62);
  setPlot(state, 2, 'radish', 2, 70);
  setPlot(state, 3, 'melon', 3, 55);
  setPlot(state, 4, 'pumpkin', 4, 48);
  setPlot(state, 5, 'tomato', 2, 66);
  setPlot(state, 6, 'radish', 1, 58);
  setPlot(state, 7, 'carrot', 1, 74);
  setPlot(state, 8, 'melon', 5, 68);
  setPlot(state, 9, 'pumpkin', 6, 60);
  setPlot(state, 10, 'radish', 0, 80);
  setPlot(state, 11, 'carrot', 2, 52);
}

/** Summer, day 9: every growth stage on show, the can in hand over a tomato bed. */
function stagePlay(state) {
  state.screen = SCREEN_PLAY;
  state.day = 8;
  state.coins = 132;
  state.earned = 148;
  setPlot(state, 0, 'tomato', 4, 78, 1); // mature, will fruit again
  setPlot(state, 1, 'carrot', 2, 46); // growing
  setPlot(state, 2, 'radish', 2, 64); // mature
  setPlot(state, 3, 'melon', 3, 52); // growing
  setPlot(state, 4, 'pumpkin', 3, 38); // growing
  setPlot(state, 5, 'tomato', 3, 88); // growing, just watered
  state.plots[6].cropId = null; // one empty bed, waiting for a decision
  state.plots[6].growth = 0;
  state.plots[6].regrowsLeft = 0;
  setPlot(state, 7, 'radish', 0, 70); // seeds, sown this morning
  setPlot(state, 8, 'carrot', 3, 58); // mature
  setPlot(state, 9, 'melon', 5, 66); // mature
  setPlot(state, 10, 'pumpkin', 1, 22); // a dry sprout, calling for the can
  setPlot(state, 11, 'radish', 1, 44); // growing
  state.seeds = { radish: 2, carrot: 1, tomato: 2, melon: 0, pumpkin: 1 };
  state.basket = { radish: 2, carrot: 3, tomato: 1, melon: 0, pumpkin: 0 };
  state.stats = { planted: 17, watered: 19, harvested: 14, sold: 9 };
  state.tool = 'can';
  const r = plotRect(5);
  state.mouse = { x: r.x + r.w / 2 - 6, y: r.y + 44, inside: true };
  state.waterAnim = 0.4;
  state.waterPlot = 5;
  state.toast = 'Watered the tomato bed — soil at 88%.';
  state.toastT = 2.6;
  state.floaters = [{ plot: 2, text: '+2 Radish', color: '#b7791f', t: 0.3 }];
  state.time = 3.2;
}

/** Autumn rain: pumpkins ripe, the basket full, every bed drinking free. */
function stageRain(state) {
  state.screen = SCREEN_PLAY;
  state.day = 13;
  state.forecast[13] = 'rain';
  state.coins = 246;
  state.earned = 264;
  setPlot(state, 0, 'pumpkin', 6, 100);
  setPlot(state, 1, 'pumpkin', 5, 100);
  setPlot(state, 2, 'carrot', 3, 100);
  setPlot(state, 3, 'tomato', 3, 100, 0);
  setPlot(state, 4, 'melon', 5, 100);
  setPlot(state, 5, 'pumpkin', 6, 100);
  setPlot(state, 6, 'radish', 2, 100);
  state.plots[7].cropId = null; // harvested this morning, lies empty
  state.plots[7].growth = 0;
  state.plots[7].regrowsLeft = 0;
  state.plots[7].moisture = 100;
  setPlot(state, 8, 'carrot', 2, 100);
  setPlot(state, 9, 'pumpkin', 4, 100);
  setPlot(state, 10, 'tomato', 4, 100, 1);
  setPlot(state, 11, 'melon', 2, 100);
  state.seeds = { radish: 3, carrot: 0, tomato: 1, melon: 1, pumpkin: 2 };
  state.basket = { radish: 0, carrot: 4, tomato: 3, melon: 1, pumpkin: 2 };
  state.stats = { planted: 28, watered: 30, harvested: 37, sold: 26 };
  state.tool = 'basket';
  const r = plotRect(0);
  state.mouse = { x: r.x + r.w / 2, y: r.y + 60, inside: true };
  state.toast = 'Rain today — every bed drinks free.';
  state.toastT = 2.6;
  state.time = 5.1;
}

/** The year's last evening: the summary screen over the finished garden. */
function stageEnd(state, garden) {
  arrangeDemoGarden(state);
  state.day = state.TOTAL_DAYS;
  state.screen = SCREEN_END;
  state.coins = 388;
  state.earned = 356;
  state.stats = { planted: 34, watered: 41, harvested: 52, sold: 49 };
  state.time = 2.4;
  return garden;
}

/**
 * Stage the named scene on `garden` and return the screen to draw.
 * Any other name stages the title.
 */
export function stageShot(name, garden) {
  const state = garden.state;
  state.screen = SCREEN_TITLE;
  if (name === 'play') stagePlay(state);
  else if (name === 'rain') stageRain(state);
  else if (name === 'end') stageEnd(state, garden);
  else arrangeDemoGarden(state);
  return state.screen;
}
