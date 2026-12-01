// Sky Lantern Squadron — keyboard + mouse state, kept apart from the game
// logic so the world never reads the DOM directly.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = 480;
    this.mouseY = 440;
    this.mouseDown = false;
    this.mouseSeen = false;
    this.pressed = new Set(); // edge-triggered keys, consumed by the loop
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouseSeen = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouseDown = true;
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  // True once for the keypress, then cleared by the main loop each frame.
  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  endFrame() {
    this.pressed.clear();
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'arrowleft')) x -= 1;
    if (this.down('d', 'arrowright')) x += 1;
    if (this.down('w', 'arrowup')) y -= 1;
    if (this.down('s', 'arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // Holding Space or the mouse button focuses the ship: slower, tighter fire.
  focusing() {
    return this.down(' ') || this.mouseDown;
  }
}
