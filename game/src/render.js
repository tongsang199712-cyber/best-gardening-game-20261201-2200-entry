// Everything the player sees: the season calendar across the top, tools and
// seed cards on the left, the twelve beds in the middle (the hero), today's
// weather, the harvest basket and the year goal on the right — plus the title
// and year-end screens. Drawing only; the rules live in garden.js. Every
// clickable thing registers a hit box here that input.js looks up.
import { CROPS, GOAL_COINS, GRID, LAYOUT, TOOLS, VIEW } from './config.js';
import { seasonAt, sellPrice, stageOf } from './garden.js';
import { weatherOf } from './weather.js';
import { drawPlant } from './plants.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const INK = '#3e2c1c';
const PAPER = '#fff7e6';
const PAPER_DARK = '#f3e3c2';
const WOOD = '#8a5a33';
const GOLD = '#f5b921';

export function plotRect(index) {
  const g = LAYOUT.garden;
  const gap = LAYOUT.plotGap;
  const w = (g.w - gap * (GRID.cols - 1)) / GRID.cols;
  const h = (g.h - gap * (GRID.rows - 1)) / GRID.rows;
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return { x: g.x + col * (w + gap), y: g.y + row * (h + gap), w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, rect, fill = PAPER) {
  ctx.fillStyle = 'rgba(62, 44, 28, 0.25)';
  roundRect(ctx, rect.x + 3, rect.y + 4, rect.w, rect.h, 14);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = WOOD;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

export function drawWeatherIcon(ctx, id, cx, cy, r) {
  if (id === 'sun') {
    ctx.strokeStyle = '#e8a100';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
      ctx.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = id === 'rain' ? '#8fa8bf' : '#c9d4dd';
  ctx.beginPath();
  ctx.arc(cx - r * 0.4, cy + r * 0.15, r * 0.52, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.1, cy - r * 0.2, r * 0.66, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.55, cy + r * 0.18, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  if (id === 'rain') {
    ctx.strokeStyle = '#4dabf7';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const dx of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * r, cy + r * 0.62);
      ctx.lineTo(cx + dx * r - r * 0.16, cy + r * 1.05);
      ctx.stroke();
    }
  }
}

function drawCoin(ctx, cx, cy, r) {
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d99400';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** The watering can, drawn at the cursor when it is the tool in hand. */
function drawCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#e8590c';
  roundRect(ctx, -6, -16, 34, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#d9480f';
  ctx.beginPath(); // spout
  ctx.moveTo(-6, -8);
  ctx.lineTo(-24, 2);
  ctx.lineTo(-20, 8);
  ctx.lineTo(-6, 2);
  ctx.fill();
  ctx.fillStyle = '#ffa94d'; // rose head
  ctx.beginPath();
  ctx.ellipse(-23, 6, 5, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9480f'; // handle
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(26, -4, 9, -0.6, 1.8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, -2, -13, 10, 20, 3);
  ctx.fill();
  ctx.restore();
}

function drawToolIcon(ctx, toolId, cx, cy) {
  if (toolId === 'can') { drawCan(ctx, cx - 3, cy + 4, 0); return; }
  if (toolId === 'seed') {
    ctx.fillStyle = '#b08968';
    roundRect(ctx, cx - 14, cy - 16, 28, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#ede0d4';
    roundRect(ctx, cx - 9, cy - 6, 18, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 4.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // basket
  ctx.fillStyle = '#c08552';
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy - 4);
  ctx.lineTo(cx + 17, cy - 4);
  ctx.lineTo(cx + 12, cy + 16);
  ctx.lineTo(cx - 12, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9a6a3f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 13, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#e03131';
  ctx.beginPath();
  ctx.arc(cx - 6, cy - 8, 5.4, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy - 9, 5, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const hits = [];
  // Fixed scatter of grass flowers, rolled once so the garden never flickers.
  const scatter = createRandom(20261201);
  const flowers = Array.from({ length: 46 }, () => ({
    x: LAYOUT.garden.x + 12 + scatter.next() * (LAYOUT.garden.w - 24),
    y: LAYOUT.garden.y + 10 + scatter.next() * (LAYOUT.garden.h - 20),
    c: ['#ff8fab', '#ffd43b', '#ffffff', '#ffa94d'][scatter.int(4)],
  }));

  function hit(x, y, w, h, act, arg) {
    hits.push({ x, y, w, h, act, arg });
  }

  function drawCalendar(state) {
    const { season } = seasonAt(Math.min(state.day, state.TOTAL_DAYS - 1));
    text(ctx, '☀ Sunpatch', 16, 37, 21, INK);
    const x0 = 168;
    const totalW = 796;
    const n = state.TOTAL_DAYS;
    const gap = 3;
    const cw = (totalW - gap * (n - 1)) / n;
    for (let d = 0; d < n; d += 1) {
      const at = seasonAt(d);
      const x = x0 + d * (cw + gap);
      const isToday = d === state.day && state.screen === SCREEN_PLAY;
      const isPast = d < state.day;
      ctx.fillStyle = at.season.grass;
      ctx.globalAlpha = isPast ? 0.45 : 1;
      roundRect(ctx, x, 8, cw, 42, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (isToday) {
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3.4;
        roundRect(ctx, x - 1.5, 6.5, cw + 3, 45, 7);
        ctx.stroke();
      }
      drawWeatherIcon(ctx, state.forecast[d], x + cw / 2, 22, 8);
      text(ctx, String(d + 1), x + cw / 2, 44, 11.5, isPast ? '#6b5136' : INK, 'center');
    }
    text(ctx, `${season.name} · Day ${Math.min(state.day + 1, state.TOTAL_DAYS)}/${state.TOTAL_DAYS}`, 958, 26, 13.5, INK, 'left');
    drawCoin(ctx, 1000, 40, 8);
    text(ctx, String(state.coins), 1014, 46, 16, INK);
    // End Day button
    const bx = 1096, by = 9, bw = 172, bh = 40;
    ctx.fillStyle = '#3d7a33';
    roundRect(ctx, bx, by, bw, bh, 9);
    ctx.fill();
    ctx.fillStyle = '#2f6128';
    roundRect(ctx, bx, by + bh - 8, bw, 8, 4);
    ctx.fill();
    text(ctx, 'End Day  ⏎', bx + bw / 2, by + 27, 17, '#ffffff', 'center');
    hit(bx, by, bw, bh, 'endday');
  }

  function drawTools(state) {
    const p = LAYOUT.leftPanel;
    panel(ctx, p);
    text(ctx, 'TOOLS', p.x + 14, p.y + 26, 13, '#8a6d3b');
    TOOLS.forEach((tool, i) => {
      const y = p.y + 38 + i * 60;
      const selected = state.tool === tool.id;
      ctx.fillStyle = selected ? '#ffe8a3' : '#fdf1d7';
      roundRect(ctx, p.x + 10, y, p.w - 20, 52, 9);
      ctx.fill();
      ctx.strokeStyle = selected ? GOLD : '#d9c39a';
      ctx.lineWidth = selected ? 3 : 1.6;
      ctx.stroke();
      drawToolIcon(ctx, tool.id, p.x + 34, y + 26);
      text(ctx, tool.name.replace('Watering ', '').replace('Harvest ', ''), p.x + 66, y + 24, 14.5, INK);
      text(ctx, `key ${tool.key}`, p.x + 66, y + 42, 11, '#8a6d3b');
      hit(p.x + 10, y, p.w - 20, 52, 'tool', tool.id);
    });
    text(ctx, 'SEEDS · click card to hold', p.x + 14, p.y + 236, 11.5, '#8a6d3b');
    CROPS.forEach((crop, i) => {
      const y = p.y + 246 + i * 93;
      const selected = state.seedId === crop.id && state.tool === 'seed';
      ctx.fillStyle = selected ? '#ffe8a3' : '#fdf1d7';
      roundRect(ctx, p.x + 10, y, p.w - 20, 84, 9);
      ctx.fill();
      ctx.strokeStyle = selected ? GOLD : '#d9c39a';
      ctx.lineWidth = selected ? 3 : 1.6;
      ctx.stroke();
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(p.x + 30, y + 24, 11, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, p.x + 48, y + 30, 15, INK);
      const bonus = crop.season === seasonAt(state.day).season.id;
      text(ctx, `${crop.days}d · sell ${crop.sell}${bonus ? ' ×2!' : ''}`, p.x + 14, y + 54, 11.5, bonus ? '#b7791f' : '#6b5136');
      text(ctx, `in pouch ×${state.seeds[crop.id]}`, p.x + 14, y + 74, 12.5, INK);
      // BUY button
      const bw = 58, bx = p.x + p.w - 10 - bw - 4, by = y + 46;
      ctx.fillStyle = state.coins >= crop.price ? '#3d7a33' : '#b9a888';
      roundRect(ctx, bx, by, bw, 30, 7);
      ctx.fill();
      drawCoin(ctx, bx + 13, by + 15, 6.5);
      text(ctx, String(crop.price), bx + 24, by + 20, 13, '#ffffff');
      hit(p.x + 10, y, p.w - 20, 84, 'seed', crop.id);
      hit(bx, by, bw, 30, 'buy', crop.id);
    });
  }

  function drawRightPanel(state) {
    const p = LAYOUT.rightPanel;
    panel(ctx, p);
    const weather = weatherOf(state.forecast[Math.min(state.day, state.TOTAL_DAYS - 1)]);
    text(ctx, 'TODAY', p.x + 14, p.y + 26, 13, '#8a6d3b');
    drawWeatherIcon(ctx, weather.id, p.x + 34, p.y + 58, 17);
    text(ctx, weather.label, p.x + 60, p.y + 54, 17, INK);
    text(ctx, weather.id === 'rain' ? 'Every bed drinks free.' : weather.id === 'sun' ? 'Soil dries fast today.' : 'A gentle day for soil.', p.x + 60, p.y + 74, 11.5, '#6b5136');
    ctx.strokeStyle = '#e3d0a8';
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 92);
    ctx.lineTo(p.x + p.w - 12, p.y + 92);
    ctx.stroke();
    text(ctx, 'HARVEST BASKET', p.x + 14, p.y + 118, 13, '#8a6d3b');
    let basketTotal = 0;
    CROPS.forEach((crop, i) => {
      const y = p.y + 128 + i * 34;
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(p.x + 24, y + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, p.x + 40, y + 15, 13.5, INK);
      const n = state.basket[crop.id];
      text(ctx, `×${n}`, p.x + p.w - 16, y + 15, 14, n > 0 ? INK : '#b9a888', 'right');
      basketTotal += n * sellPrice(crop, state.day);
    });
    const sy = p.y + 306;
    ctx.fillStyle = basketTotal > 0 ? '#b7791f' : '#b9a888';
    roundRect(ctx, p.x + 10, sy, p.w - 20, 40, 9);
    ctx.fill();
    text(ctx, basketTotal > 0 ? `Sell all · ${basketTotal}c` : 'Sell all', p.x + p.w / 2, sy + 26, 15, '#ffffff', 'center');
    hit(p.x + 10, sy, p.w - 20, 40, 'sell');
    text(ctx, 'YEAR GOAL', p.x + 14, p.y + 386, 13, '#8a6d3b');
    const gy = p.y + 398;
    ctx.fillStyle = '#e9dcc0';
    roundRect(ctx, p.x + 12, gy, p.w - 24, 18, 9);
    ctx.fill();
    const frac = Math.min(1, state.earned / GOAL_COINS);
    if (frac > 0) {
      ctx.fillStyle = GOLD;
      roundRect(ctx, p.x + 12, gy, (p.w - 24) * frac, 18, 9);
      ctx.fill();
    }
    text(ctx, `${state.earned} / ${GOAL_COINS} coins earned`, p.x + 14, gy + 38, 12, '#6b5136');
    text(ctx, 'SEASON BONUS', p.x + 14, p.y + 478, 13, '#8a6d3b');
    const { season } = seasonAt(state.day);
    const bonusCrops = CROPS.filter((c) => c.season === season.id).map((c) => c.name).join(' & ');
    text(ctx, `${bonusCrops} sell`, p.x + 14, p.y + 500, 12.5, INK);
    text(ctx, 'for double in', p.x + 14, p.y + 518, 12.5, INK);
    text(ctx, `${season.name}.`, p.x + 14, p.y + 536, 12.5, INK);
    text(ctx, 'FIELD NOTES', p.x + 14, p.y + 576, 13, '#8a6d3b');
    text(ctx, `Planted ${state.stats.planted} · Watered ${state.stats.watered}`, p.x + 14, p.y + 598, 12, '#6b5136');
    text(ctx, `Harvested ${state.stats.harvested} · Sold ${state.stats.sold}`, p.x + 14, p.y + 618, 12, '#6b5136');
    text(ctx, 'Dry beds stop growing.', p.x + 14, p.y + 652, 12, '#6b5136');
    text(ctx, 'Rain waters everything.', p.x + 14, p.y + 672, 12, '#6b5136');
    text(ctx, 'Tomatoes fruit twice.', p.x + 14, p.y + 692, 12, '#6b5136');
  }

  function drawPlot(state, index) {
    const r = plotRect(index);
    const plot = state.plots[index];
    const hover = state.mouse.inside
      && state.mouse.x >= r.x && state.mouse.x <= r.x + r.w
      && state.mouse.y >= r.y && state.mouse.y <= r.y + r.h;
    // wooden frame
    ctx.fillStyle = WOOD;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = '#a4713e';
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, 10, 5);
    ctx.fill();
    // soil, darker the wetter it is
    const wet = plot.moisture / 100;
    const sr = Math.round(169 - wet * 76);
    const sg = Math.round(116 - wet * 55);
    const sb = Math.round(63 - wet * 29);
    ctx.fillStyle = `rgb(${sr}, ${sg}, ${sb})`;
    roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 9);
    ctx.fill();
    // furrows
    ctx.strokeStyle = 'rgba(62, 44, 28, 0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const fy = r.y + 14 + i * ((r.h - 66) / 3);
      ctx.beginPath();
      ctx.moveTo(r.x + 16, fy);
      ctx.lineTo(r.x + r.w - 16, fy);
      ctx.stroke();
    }
    if (hover && state.screen === SCREEN_PLAY) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 12);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 52;
    if (plot.cropId) {
      const crop = CROPS.find((c) => c.id === plot.cropId);
      const stage = stageOf(plot);
      const sway = Math.sin(state.time * 1.6 + index * 1.7) * 0.03;
      if (stage === 3) {
        ctx.fillStyle = 'rgba(255, 212, 59, 0.20)';
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 34, 62, 48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawPlant(ctx, crop, stage, cx, baseY, sway);
      // info strip
      ctx.fillStyle = 'rgba(255, 247, 230, 0.92)';
      roundRect(ctx, r.x + 10, r.y + r.h - 42, r.w - 20, 32, 7);
      ctx.fill();
      text(ctx, crop.name, r.x + 18, r.y + r.h - 21, 13.5, INK);
      const label = stage === 3 ? 'READY!' : `${plot.growth}/${crop.days}d`;
      text(ctx, label, r.x + r.w - 18, r.y + r.h - 21, 12.5, stage === 3 ? '#b7791f' : '#6b5136', 'right');
      // stage dots
      for (let s = 0; s < 4; s += 1) {
        ctx.fillStyle = s <= stage ? crop.hue : '#d9c39a';
        ctx.beginPath();
        ctx.arc(r.x + 24 + s * 15, r.y + 22, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (stage < 3 && plot.moisture < 30) {
        ctx.fillStyle = '#e03131';
        roundRect(ctx, r.x + r.w - 62, r.y + 10, 52, 20, 6);
        ctx.fill();
        text(ctx, 'DRY!', r.x + r.w - 36, r.y + 24.5, 11.5, '#ffffff', 'center');
      }
    } else {
      ctx.strokeStyle = 'rgba(255, 247, 230, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 26, 44, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'empty bed', cx, baseY - 21, 13, 'rgba(255,247,230,0.75)', 'center', 600);
    }
    // moisture bar along the frame's bottom
    ctx.fillStyle = 'rgba(62,44,28,0.35)';
    roundRect(ctx, r.x + 10, r.y + r.h - 7, r.w - 20, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#4dabf7';
    if (plot.moisture > 1) {
      roundRect(ctx, r.x + 10, r.y + r.h - 7, (r.w - 20) * (plot.moisture / 100), 4, 2);
      ctx.fill();
    }
    // watering droplets while the can tips over this bed
    if (state.waterAnim > 0 && state.waterPlot === index) {
      ctx.fillStyle = 'rgba(77, 171, 247, 0.85)';
      for (let i = 0; i < 9; i += 1) {
        const dx = ((i * 37) % 90) - 45;
        const dy = ((state.time * 260 + i * 23) % 54);
        ctx.beginPath();
        ctx.ellipse(cx + dx, r.y + 26 + dy, 2.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    hit(r.x, r.y, r.w, r.h, 'plot', index);
  }

  function drawGarden(state) {
    const g = LAYOUT.garden;
    const { season } = seasonAt(Math.min(state.day, state.TOTAL_DAYS - 1));
    ctx.fillStyle = season.grass;
    roundRect(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 16);
    ctx.fill();
    // mow stripes
    ctx.fillStyle = season.grassDark;
    for (let i = 0; i < 6; i += 2) {
      ctx.fillRect(g.x - 6, g.y + (g.h / 6) * i, g.w + 12, g.h / 6);
    }
    // fence along the top
    ctx.fillStyle = '#b08968';
    for (let x = g.x + 6; x < g.x + g.w; x += 46) ctx.fillRect(x, g.y - 2, 7, 18);
    ctx.fillRect(g.x - 2, g.y + 2, g.w + 4, 5);
    // scattered flowers, kept clear of the beds' glow by low alpha
    ctx.globalAlpha = 0.8;
    for (const f of flowers) {
      ctx.fillStyle = f.c;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state, i);
    // floaters rise over their bed
    for (const f of state.floaters) {
      const r = plotRect(f.plot);
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
      text(ctx, f.text, r.x + r.w / 2, r.y + 66 - f.t * 34, 15, f.color, 'center');
      ctx.globalAlpha = 1;
    }
    // rain streaks on a rainy day
    if (state.screen === SCREEN_PLAY && state.forecast[state.day] === 'rain') {
      ctx.strokeStyle = 'rgba(190, 225, 255, 0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 60; i += 1) {
        const x = g.x + ((i * 67 + Math.floor(state.time * 300)) % Math.floor(g.w));
        const y = g.y + ((i * 97 + Math.floor(state.time * 620)) % Math.floor(g.h));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 13);
        ctx.stroke();
      }
    }
  }

  function drawToast(state) {
    if (state.toastT <= 0 || !state.toast) return;
    ctx.globalAlpha = Math.min(1, state.toastT);
    const w = Math.min(760, 26 + state.toast.length * 8.4);
    // A banner under the calendar: it never covers a bed's name strip.
    ctx.fillStyle = 'rgba(62, 44, 28, 0.88)';
    roundRect(ctx, VIEW.width / 2 - w / 2, 64, w, 32, 16);
    ctx.fill();
    text(ctx, state.toast, VIEW.width / 2, 86, 14.5, '#fff7e6', 'center', 600);
    ctx.globalAlpha = 1;
  }

  function drawCursorTool(state) {
    if (state.screen !== SCREEN_PLAY || !state.mouse.inside) return;
    const { x, y } = state.mouse;
    if (state.tool === 'can') {
      drawCan(ctx, x + 16, y + 12, state.waterAnim > 0 ? -0.55 : -0.08);
    } else if (state.tool === 'seed') {
      const crop = CROPS.find((c) => c.id === state.seedId);
      ctx.fillStyle = '#b08968';
      roundRect(ctx, x + 6, y + 2, 24, 30, 4);
      ctx.fill();
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(x + 18, y + 17, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawToolIcon(ctx, 'basket', x + 16, y + 12);
    }
  }

  function drawTitle(state) {
    drawGarden(state);
    ctx.fillStyle = 'rgba(32, 48, 28, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, { x: 340, y: 196, w: 600, h: 380 });
    text(ctx, 'SUNPATCH', 640, 316, 64, '#3d7a33', 'center', 800);
    text(ctx, 'GARDEN', 640, 380, 64, '#b7791f', 'center', 800);
    text(ctx, 'Plant · Water · Harvest through three seasons.', 640, 424, 18, INK, 'center', 600);
    text(ctx, 'Fast radishes or slow pumpkins? Every crop pays on its own', 640, 462, 14.5, '#6b5136', 'center', 500);
    text(ctx, 'schedule — and each sells for double in its own season.', 640, 484, 14.5, '#6b5136', 'center', 500);
    ctx.fillStyle = '#3d7a33';
    roundRect(ctx, 490, 506, 300, 46, 10);
    ctx.fill();
    text(ctx, 'Start the year  ▶', 640, 535, 18, '#ffffff', 'center');
    hit(490, 506, 300, 46, 'start');
    text(ctx, 'Click a bed with the seed bag · 1/2/3 tools · Space ends the day', 640, 640, 13.5, '#fff7e6', 'center', 600);
    text(ctx, 'Sunpatch Garden · build 1', 1270, 790, 11, 'rgba(255,247,230,0.65)', 'right', 600);
  }

  function drawEnd(state, garden) {
    drawGarden(state);
    ctx.fillStyle = 'rgba(32, 48, 28, 0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(ctx, { x: 390, y: 150, w: 500, h: 500 });
    text(ctx, 'THE YEAR IN SUNPATCH', 640, 214, 25, INK, 'center', 800);
    text(ctx, garden.rank(), 640, 330, 110, '#b7791f', 'center', 800);
    text(ctx, 'garden rank', 640, 362, 14, '#8a6d3b', 'center', 600);
    const rows = [
      ['Coins earned', `${state.earned} / ${GOAL_COINS} goal`],
      ['Coins in purse', String(state.coins)],
      ['Crops planted', String(state.stats.planted)],
      ['Beds watered', String(state.stats.watered)],
      ['Items harvested', String(state.stats.harvested)],
      ['Items sold', String(state.stats.sold)],
    ];
    rows.forEach((row, i) => {
      const y = 404 + i * 30;
      text(ctx, row[0], 440, y, 15.5, '#6b5136', 'left', 600);
      text(ctx, row[1], 840, y, 15.5, INK, 'right');
    });
    ctx.fillStyle = '#3d7a33';
    roundRect(ctx, 490, 596, 300, 46, 10);
    ctx.fill();
    text(ctx, 'Grow another year  ▶', 640, 625, 17, '#ffffff', 'center');
    hit(490, 596, 300, 46, 'start');
  }

  function draw(state, garden) {
    hits.length = 0;
    ctx.fillStyle = PAPER_DARK;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.screen === SCREEN_TITLE) { drawTitle(state); return; }
    if (state.screen === SCREEN_END) { drawEnd(state, garden); return; }
    drawCalendar(state);
    drawTools(state);
    drawRightPanel(state);
    drawGarden(state);
    drawToast(state);
    drawCursorTool(state);
  }

  return { draw, hits, plotRect };
}
