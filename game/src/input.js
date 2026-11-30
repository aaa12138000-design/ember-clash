// Ember Clash — keyboard and mouse input with per-frame edge detection.
// The game reads `down` for held keys (walk, block) and `pressed` for keys
// that went down this frame (jump, attacks), so a tap never gets lost between
// fixed steps and a held key never fires twice.

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  held(code) {
    return this.down.has(code);
  }

  hit(code) {
    return this.pressed.has(code);
  }

  // Call once at the end of each fixed step: edges live for exactly one step.
  endStep() {
    this.pressed.clear();
  }

  // The browser's own key handling must not scroll the page mid-match.
  static preventScroll(e) {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
    if (keys.includes(e.code)) e.preventDefault();
  }
}

// Mouse position in canvas pixels, plus clicks that happened this frame.
export class Mouse {
  constructor(canvas) {
    this.x = 0;
    this.y = 0;
    this.clicked = false;
    this.clickX = 0;
    this.clickY = 0;
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.clicked = true;
    });
  }

  // True once when a click lands inside the rectangle; consumes the click.
  takeClick(x, y, w, h) {
    if (!this.clicked) return false;
    const inside = this.clickX >= x && this.clickX <= x + w && this.clickY >= y && this.clickY <= y + h;
    if (inside) this.clicked = false;
    return inside;
  }

  endStep() {
    this.clicked = false;
  }
}
