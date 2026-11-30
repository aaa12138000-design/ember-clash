// Keyboard input for two players sharing one keyboard, plus the menu keys.
// Player 1: A/D to move, W to jump, S to block, F punch, G kick, H special.
// Player 2: arrow keys to move/jump/block, comma punch, period kick, slash special.
// This module keeps the live key set and, once per step, turns it into a
// per-player intent with edge detection (pressed-this-step) for the actions
// that must fire exactly once per key press.

/** Physical key codes for player 1, by action. */
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

/** Physical key codes for player 2, by action. */
export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

/** A fresh, empty intent: what one player wants on this step. */
export function emptyIntent() {
  return {
    left: false,
    right: false,
    jump: false, // held down
    jumpPressed: false, // edge: went down on this step
    block: false,
    punchPressed: false,
    kickPressed: false,
    specialPressed: false,
  };
}

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // codes that went down since the last step
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (!this.down.has(event.code)) this.pressed.add(event.code);
      this.down.add(event.code);
      // Arrows and space would scroll the page; the game owns them while it runs.
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    this.onBlur = () => {
      this.down.clear();
      this.pressed.clear();
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  /** One player's intent for this step, from the live keys. */
  intent(keys) {
    const out = emptyIntent();
    out.left = this.down.has(keys.left);
    out.right = this.down.has(keys.right);
    out.jump = this.down.has(keys.jump);
    out.jumpPressed = this.pressed.has(keys.jump);
    out.block = this.down.has(keys.block);
    out.punchPressed = this.pressed.has(keys.punch);
    out.kickPressed = this.pressed.has(keys.kick);
    out.specialPressed = this.pressed.has(keys.special);
    return out;
  }

  /** True when any key went down on this step (for menu navigation). */
  anyPressed() {
    return this.pressed.size > 0;
  }

  /** Clear the edge set once a step has consumed it. */
  endStep() {
    this.pressed.clear();
  }
}
