// The garden itself: state and rules, no drawing. Twelve beds, a purse, a
// seed pouch and a harvest basket, and a year of eighteen days. Every action
// answers at once (a toast and a floating note the renderer shows), water and
// soil carry between days, and ending the day is the only clock.
import { CROPS, GRID, GROW_MIN_MOISTURE, SEASONS, START_COINS, WATER_AMOUNT } from './config.js';
import { buildForecast, weatherOf } from './weather.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const PLOT_COUNT = GRID.cols * GRID.rows;
const TOTAL_DAYS = SEASONS.reduce((sum, s) => sum + s.days, 0);

function emptyPlot() {
  return { cropId: null, growth: 0, moisture: 55, regrowsLeft: 0 };
}

function cropOf(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Growth stage 0..3: seed, sprout, growing, mature. Mature is growth >= days. */
export function stageOf(plot) {
  if (!plot.cropId) return -1;
  const crop = cropOf(plot.cropId);
  if (plot.growth >= crop.days) return 3;
  if (plot.growth <= 0) return 0;
  if (plot.growth < crop.days / 2) return 1;
  return 2;
}

/** Which season a 0-based day index falls in, and the day within it. */
export function seasonAt(dayIndex) {
  let rest = dayIndex;
  for (let i = 0; i < SEASONS.length; i += 1) {
    if (rest < SEASONS[i].days) return { season: SEASONS[i], index: i, dayInSeason: rest };
    rest -= SEASONS[i].days;
  }
  const last = SEASONS.length - 1;
  return { season: SEASONS[last], index: last, dayInSeason: SEASONS[last].days - 1 };
}

/** The sell price of one item of a crop on a given day (season bonus doubles). */
export function sellPrice(crop, dayIndex) {
  return crop.season === seasonAt(dayIndex).season.id ? crop.sell * 2 : crop.sell;
}

export function createGarden(random) {
  const state = {
    screen: SCREEN_TITLE,
    day: 0, // 0-based; the year ends when day reaches TOTAL_DAYS
    TOTAL_DAYS,
    coins: START_COINS,
    earned: 0,
    forecast: buildForecast(random),
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds: Object.fromEntries(CROPS.map((crop) => [crop.id, crop.id === 'radish' ? 3 : crop.id === 'carrot' ? 2 : 0])),
    basket: Object.fromEntries(CROPS.map((crop) => [crop.id, 0])),
    tool: 'seed',
    seedId: 'radish',
    mouse: { x: -100, y: -100, inside: false },
    waterAnim: 0, // counts down while the can tips over a bed
    waterPlot: -1,
    toast: '',
    toastT: 0,
    floaters: [], // {x, y, text, color, t} notes that rise and fade
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0 },
    time: 0,
  };

  function toast(text) {
    state.toast = text;
    state.toastT = 2.6;
  }

  function floater(plotIndex, text, color) {
    state.floaters.push({ plot: plotIndex, text, color, t: 0 });
  }

  /** Plant the selected seed in a bed. True when it happened. */
  function plant(index) {
    const plot = state.plots[index];
    if (plot.cropId) { toast('That bed is taken — harvest or pick an empty one.'); return false; }
    const crop = cropOf(state.seedId);
    if (state.seeds[crop.id] <= 0) { toast(`No ${crop.name} seeds left — buy more on the seed card.`); return false; }
    state.seeds[crop.id] -= 1;
    plot.cropId = crop.id;
    plot.growth = 0;
    plot.regrowsLeft = crop.regrow;
    state.stats.planted += 1;
    floater(index, `+ ${crop.name} seed`, '#3d7a33');
    return true;
  }

  /** Tip the can over a bed: moisture up, soil darkens, a short animation. */
  function water(index) {
    const plot = state.plots[index];
    plot.moisture = Math.min(100, plot.moisture + WATER_AMOUNT);
    state.waterAnim = 0.45;
    state.waterPlot = index;
    state.stats.watered += 1;
    floater(index, 'Watered', '#2b6cb0');
    return true;
  }

  /** Gather a mature crop into the basket (a regrow crop stays, one round less grown). */
  function harvest(index) {
    const plot = state.plots[index];
    if (!plot.cropId) { toast('Nothing grows here yet — plant a seed first.'); return false; }
    const crop = cropOf(plot.cropId);
    if (stageOf(plot) < 3) { toast(`${crop.name} is still growing (${plot.growth}/${crop.days} days).`); return false; }
    state.basket[crop.id] += crop.yield;
    state.stats.harvested += crop.yield;
    floater(index, `+${crop.yield} ${crop.name}`, '#b7791f');
    if (plot.regrowsLeft > 0) {
      plot.regrowsLeft -= 1;
      plot.growth = crop.days - 1;
      toast(`${crop.name} gathered — the plant fruits once more.`);
    } else {
      plot.cropId = null;
      plot.growth = 0;
      plot.regrowsLeft = 0;
    }
    return true;
  }

  /** Buy one seed of a crop, when the purse allows. */
  function buySeed(cropId) {
    const crop = cropOf(cropId);
    if (state.coins < crop.price) { toast(`A ${crop.name} seed costs ${crop.price} coins — sell the harvest first.`); return false; }
    state.coins -= crop.price;
    state.seeds[cropId] += 1;
    state.seedId = cropId;
    state.tool = 'seed';
    toast(`Bought a ${crop.name} seed (${crop.price} coins).`);
    return true;
  }

  /** Sell everything in the basket at today's prices. */
  function sellAll() {
    let total = 0;
    let count = 0;
    for (const crop of CROPS) {
      const n = state.basket[crop.id];
      if (n > 0) {
        total += n * sellPrice(crop, state.day);
        count += n;
        state.basket[crop.id] = 0;
      }
    }
    if (count === 0) { toast('The basket is empty — harvest something first.'); return false; }
    state.coins += total;
    state.earned += total;
    state.stats.sold += count;
    toast(`Sold ${count} items for ${total} coins.`);
    return true;
  }

  /**
   * End the day: weather lands first (rain soaks every bed, sun dries them),
   * then each bed that ends the day wet enough grows one day. On the last
   * evening the year closes and the summary screen takes over.
   */
  function endDay() {
    if (state.day >= TOTAL_DAYS) return false;
    const weather = weatherOf(state.forecast[state.day]);
    for (const plot of state.plots) {
      if (weather.id === 'rain') plot.moisture = 100;
      else plot.moisture = Math.max(0, plot.moisture - weather.dryLoss);
      if (plot.cropId && plot.moisture >= GROW_MIN_MOISTURE) {
        const crop = cropOf(plot.cropId);
        if (plot.growth < crop.days) plot.growth += 1;
      }
    }
    state.day += 1;
    if (state.day >= TOTAL_DAYS) {
      state.screen = SCREEN_END;
      toast('The year is done — here is how the garden fared.');
    } else {
      const now = seasonAt(state.day);
      toast(`Day ${state.day + 1} of ${TOTAL_DAYS} — ${now.season.name}, ${weatherOf(state.forecast[state.day]).label.toLowerCase()} ahead.`);
    }
    return true;
  }

  /** The year's grade, from coins earned against the goal. */
  function rank() {
    if (state.earned >= 320) return 'S';
    if (state.earned >= 240) return 'A';
    if (state.earned >= 160) return 'B';
    if (state.earned >= 80) return 'C';
    return 'D';
  }

  /** Advance animations and notes; the rules above are the only other writes. */
  function tick(dt) {
    state.time += dt;
    if (state.waterAnim > 0) state.waterAnim = Math.max(0, state.waterAnim - dt);
    if (state.toastT > 0) state.toastT = Math.max(0, state.toastT - dt);
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.1);
  }

  return { state, plant, water, harvest, buySeed, sellAll, endDay, rank, tick, TOTAL_DAYS };
}
