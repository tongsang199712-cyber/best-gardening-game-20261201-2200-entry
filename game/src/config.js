// Sunpatch Garden's numbers: the field's shape, the crop catalogue, the three
// seasons and the palette each season paints with. Everything tunable lives
// here so the rules (garden.js) and the drawing (render.js, plants.js) read
// the same facts.

export const VIEW = { width: 1280, height: 800, step: 1 / 60 };

/** The beds: 4 across, 3 down. The garden is the hero, so it takes the middle. */
export const GRID = { cols: 4, rows: 3 };

/** Layout rectangles the renderer and the input hit-tests share. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 58 },
  leftPanel: { x: 8, y: 66, w: 188, h: 726 },
  rightPanel: { x: 1084, y: 66, w: 188, h: 726 },
  garden: { x: 204, y: 66, w: 872, h: 726 },
  plotGap: 14,
};

/** Weather kinds, worst to best for a thirsty garden. */
export const WEATHER = {
  sun: { id: 'sun', label: 'Sunny', dryLoss: 34, icon: 'sun' },
  cloud: { id: 'cloud', label: 'Cloudy', dryLoss: 16, icon: 'cloud' },
  rain: { id: 'rain', label: 'Rain', dryLoss: -100, icon: 'rain' },
};

/**
 * The crop catalogue. `days` is how many watered days a crop needs to mature;
 * `price` buys one seed, `sell` is what one harvested item earns, `yield` how
 * many items a mature plant gives. `season` names the season that doubles the
 * sell price (the calendar choice the game is built around). `regrow` crops
 * fruit once more after a harvest instead of clearing the bed.
 */
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 2, price: 4, sell: 7, yield: 2, season: 'spring', regrow: 0, hue: '#e5484d' },
  { id: 'carrot', name: 'Carrot', days: 3, price: 6, sell: 11, yield: 2, season: 'spring', regrow: 0, hue: '#f76b15' },
  { id: 'tomato', name: 'Tomato', days: 4, price: 9, sell: 13, yield: 3, season: 'summer', regrow: 1, hue: '#d13438' },
  { id: 'melon', name: 'Star Melon', days: 5, price: 14, sell: 30, yield: 1, season: 'summer', regrow: 0, hue: '#46a758' },
  { id: 'pumpkin', name: 'Pumpkin', days: 6, price: 16, sell: 38, yield: 1, season: 'autumn', regrow: 0, hue: '#e8590c' },
];

/** The year: three seasons of six days. Palettes shift as the year turns. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 6, sky: '#ffe9f2', grass: '#8fd07a', grassDark: '#79bd63', petal: '#ffb7d5' },
  { id: 'summer', name: 'Summer', days: 6, sky: '#d8f3ff', grass: '#5fbf6e', grassDark: '#4cab5c', petal: '#fff3a3' },
  { id: 'autumn', name: 'Autumn', days: 6, sky: '#ffedd5', grass: '#d9a441', grassDark: '#c28f31', petal: '#ff9d5c' },
];

/** Coins the gardener starts with, and the year's earnings goal for an S rank. */
export const START_COINS = 40;
export const GOAL_COINS = 320;

/** Soil moisture runs 0..100; a bed grows on a day it ends at or above this. */
export const GROW_MIN_MOISTURE = 30;
/** One watering from the can adds this much moisture. */
export const WATER_AMOUNT = 48;

/** Tool ids, in the order the toolbar shows them. */
export const TOOLS = [
  { id: 'can', name: 'Watering Can', key: '1' },
  { id: 'seed', name: 'Seed Bag', key: '2' },
  { id: 'basket', name: 'Harvest Basket', key: '3' },
];
