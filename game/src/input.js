// Verdania — input: mouse clicks on beds and buttons, keyboard tools and
// movement, and touch taps (the same clicks, so touch never fights the
// mouse). Keyboard focus plot is moved with WASD/arrows and acted on with
// Enter/Space, so the whole game plays without a mouse too.

export class Input {
  constructor(canvas, viewWidth, viewHeight) {
    this.canvas = canvas;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.mouse = { x: 0, y: 0, down: false };
    this.clicked = null; // {x, y} for one frame after a press
    this.keys = new Set();
    this.pressed = new Set(); // keys that went down this frame
    canvas.addEventListener('pointermove', (e) => {
      const p = this.point(e);
      this.mouse.x = p.x; this.mouse.y = p.y;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = this.point(e);
      this.mouse.x = p.x; this.mouse.y = p.y;
      this.mouse.down = true;
      this.clicked = p;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* older browser */ }
    });
    canvas.addEventListener('pointerup', () => { this.mouse.down = false; });
    window.addEventListener('keydown', (e) => {
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  /** Convert a pointer event to game coordinates using the canvas scale. */
  point(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.viewWidth,
      y: ((e.clientY - rect.top) / rect.height) * this.viewHeight,
    };
  }

  endFrame() {
    this.clicked = null;
    this.pressed.clear();
  }
}

export function hitTest(hits, x, y) {
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
  }
  return null;
}
