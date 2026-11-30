// How every crop looks at every stage, drawn with canvas paths only. Stage 0
// is seeds in the soil, 1 a sprout, 2 a growing plant with buds, 3 the mature
// plant wearing its harvest — each crop keeps its own silhouette and colour
// at all four stages, so a bed reads at a glance from across the garden.

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, yBase, height, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.quadraticCurveTo(x + 3, yBase - height * 0.6, x, yBase - height);
  ctx.stroke();
}

function fruit(ctx, x, y, r, color, shine = true) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (shine) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Seeds: three pale dots pressed into the soil row. */
function drawSeeds(ctx, cx, baseY, crop) {
  ctx.fillStyle = '#f5e6c8';
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, baseY - 6, 5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = crop.hue;
  ctx.beginPath();
  ctx.arc(cx, baseY - 14, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

/** A sprout: one stem, two first leaves, the same for every crop but tinted. */
function drawSprout(ctx, cx, baseY, crop, sway) {
  stem(ctx, cx, baseY, 26, '#4c9a4c');
  leaf(ctx, cx, baseY - 24, 20, -0.7 + sway, '#5dbb63');
  leaf(ctx, cx, baseY - 24, 20, 0.7 + Math.PI + sway, '#4cab54');
  ctx.fillStyle = crop.hue;
  ctx.beginPath();
  ctx.arc(cx, baseY - 30, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawRadish(ctx, cx, baseY, stage, sway) {
  const green = '#57ab5a';
  if (stage === 2) {
    for (let i = -2; i <= 2; i += 1) leaf(ctx, cx, baseY - 8, 30, -Math.PI / 2 + i * 0.34 + sway, green);
    ctx.fillStyle = '#f6c9cc';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: a red bulb shouldering out of the soil under a leafy crown.
  for (let i = -2; i <= 2; i += 1) leaf(ctx, cx, baseY - 22, 40, -Math.PI / 2 + i * 0.36 + sway, i % 2 ? '#57ab5a' : '#49984e');
  ctx.fillStyle = '#e5484d';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 8, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(cx - 6, baseY - 14, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCarrot(ctx, cx, baseY, stage, sway) {
  const green = '#3f9142';
  // Feathery tops at both stages; the orange shoulder shows only when mature.
  const fronds = stage === 3 ? 7 : 5;
  const len = stage === 3 ? 52 : 40;
  for (let i = 0; i < fronds; i += 1) {
    const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.3 + sway;
    leaf(ctx, cx, baseY - 6, len, a, i % 2 ? green : '#55a758');
  }
  if (stage === 3) {
    ctx.fillStyle = '#f76b15';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffa94d';
    ctx.beginPath();
    ctx.ellipse(cx - 4, baseY - 6, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTomato(ctx, cx, baseY, stage, sway) {
  // A staked vine: the stake is there from the growing stage on.
  ctx.strokeStyle = '#9a6a3f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + 26, baseY);
  ctx.lineTo(cx + 26, baseY - 104);
  ctx.stroke();
  stem(ctx, cx, baseY, 74, '#3f9142');
  for (let i = 0; i < 5; i += 1) {
    leaf(ctx, cx, baseY - 18 - i * 14, 30, -0.6 + (i % 2) * 1.9 + sway, i % 2 ? '#57ab5a' : '#49984e');
  }
  if (stage === 2) {
    fruit(ctx, cx - 13, baseY - 52, 7, '#a9d97c', false);
    fruit(ctx, cx + 12, baseY - 34, 6, '#a9d97c', false);
    fruit(ctx, cx - 4, baseY - 70, 5.4, '#ffd43b', false);
    return;
  }
  fruit(ctx, cx - 15, baseY - 56, 13, '#d13438');
  fruit(ctx, cx + 13, baseY - 38, 11.5, '#e03131');
  fruit(ctx, cx - 3, baseY - 76, 10, '#c92a2a');
}

function drawMelon(ctx, cx, baseY, stage, sway) {
  // A sprawler: vines run along the soil with broad leaves.
  ctx.strokeStyle = '#3f9142';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 52, baseY - 6);
  ctx.quadraticCurveTo(cx, baseY - 20, cx + 52, baseY - 8);
  ctx.stroke();
  const leaves = stage === 3 ? 5 : 4;
  for (let i = 0; i < leaves; i += 1) {
    const x = cx - 44 + i * 22;
    leaf(ctx, x, baseY - 10, 26, -Math.PI / 2 + (i % 2 ? 0.5 : -0.5) + sway, i % 2 ? '#57ab5a' : '#49984e');
  }
  if (stage === 2) {
    fruit(ctx, cx + 6, baseY - 10, 9, '#a9d97c', false);
    return;
  }
  // Mature: one big striped melon resting on the soil.
  ctx.fillStyle = '#46a758';
  ctx.beginPath();
  ctx.ellipse(cx + 4, baseY - 16, 30, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f7d3c';
  ctx.lineWidth = 3;
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.ellipse(cx + 4 + dx * 0.55, baseY - 16, Math.abs(dx) * 0.42 + 3, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  ctx.beginPath();
  ctx.ellipse(cx - 8, baseY - 26, 9, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkin(ctx, cx, baseY, stage, sway) {
  ctx.strokeStyle = '#3f9142';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 56, baseY - 4);
  ctx.quadraticCurveTo(cx, baseY - 16, cx + 56, baseY - 5);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const x = cx - 42 + i * 28;
    leaf(ctx, x, baseY - 8, 30, -Math.PI / 2 + (i % 2 ? 0.55 : -0.55) + sway, i % 2 ? '#4cab54' : '#3f9142');
  }
  if (stage === 2) {
    fruit(ctx, cx + 2, baseY - 10, 9, '#ffd43b', false);
    return;
  }
  // Mature: a ribbed orange pumpkin, the biggest thing in the garden.
  ctx.fillStyle = '#e8590c';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 20, 34, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9480f';
  ctx.lineWidth = 3;
  for (const dx of [-20, -9, 9, 20]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx * 0.72, baseY - 20, 8.5, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5c7c2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 44);
  ctx.quadraticCurveTo(cx + 3, baseY - 52, cx + 9, baseY - 53);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - 13, baseY - 32, 8, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

const PAINTERS = { radish: drawRadish, carrot: drawCarrot, tomato: drawTomato, melon: drawMelon, pumpkin: drawPumpkin };

/**
 * Draw `crop` at growth `stage` in a bed whose soil surface sits at `baseY`,
 * centred on `cx`. `sway` is a small rotation (radians) from the breeze.
 */
export function drawPlant(ctx, crop, stage, cx, baseY, sway = 0) {
  if (stage === 0) { drawSeeds(ctx, cx, baseY, crop); return; }
  if (stage === 1) { drawSprout(ctx, cx, baseY, crop, sway); return; }
  PAINTERS[crop.id](ctx, cx, baseY, stage, sway);
}
