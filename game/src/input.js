// Mouse and keyboard input. The renderer rebuilds its hit boxes every frame;
// a click looks up the topmost box under the point and turns it into a game
// action here, so this file holds no layout knowledge of its own.
import { TOOLS } from './config.js';

export function createInput(canvas, hooks) {
  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    hooks.move(p.x, p.y, true);
  });
  canvas.addEventListener('pointerleave', () => hooks.move(-100, -100, false));
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    hooks.click(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) { hooks.tool(tool.id); return; }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      hooks.confirm();
    }
  });

  /** The action registered for a point, or null. Later hits sit on top. */
  function hitAt(hits, x, y) {
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  return { hitAt };
}
