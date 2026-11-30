// Ember Clash — the Fighter: one combatant's body, state machine and moves.
// A fighter is a small state machine (idle, walk, jump, attack, block, hurt,
// ko, win) driven by fixed-step updates. Attacks carry their own timing table
// from config.js; the fighter only counts frames and reports its hitbox.

import { FIELD, MOVES, HITSTUN } from './config.js';

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = FIELD.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null; // { kind, frame, hasHit }
    this.blocking = false;
    this.onGround = true;
    this.walkPhase = 0;
    this.koFall = 0; // 0 upright .. 1 flat on the ground
  }

  get width() {
    return this.def.width;
  }

  get height() {
    return this.def.height;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hurt' || this.state === 'ko';
  }

  get alive() {
    return this.health > 0;
  }

  // The body box other fighters test their attacks against.
  hurtbox() {
    const h = this.state === 'ko' ? this.height * 0.45 : this.height;
    return {
      x: this.x - this.width / 2,
      y: this.y - h,
      w: this.width,
      h,
    };
  }

  // The striking box while an attack is in its active frames, or null.
  hitbox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const move = MOVES[this.attack.kind];
    const f = this.attack.frame;
    if (f < move.startup || f >= move.startup + move.active) return null;
    const reach = move.range;
    const front = this.x + (this.facing * this.width) / 2;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - this.height * (this.attack.kind === 'kick' ? 0.55 : 0.72),
      w: reach,
      h: this.attack.kind === 'kick' ? 34 : 30,
    };
  }

  startAttack(kind) {
    if (this.busy || !this.onGround) return false;
    if (kind === 'special' && this.meter < 100) return false;
    if (kind === 'special') this.meter = 0;
    this.state = 'attack';
    this.stateFrame = 0;
    this.attack = { kind, frame: 0, hasHit: false };
    return true;
  }

  startBlock() {
    if (this.busy || !this.onGround) return false;
    this.state = 'block';
    this.stateFrame = 0;
    this.blocking = true;
    return true;
  }

  stopBlock() {
    if (this.state === 'block') {
      this.state = 'idle';
      this.stateFrame = 0;
    }
    this.blocking = false;
  }

  jump() {
    if (this.busy || !this.onGround) return false;
    this.vy = this.def.jumpVel;
    this.onGround = false;
    this.state = 'jump';
    this.stateFrame = 0;
    return true;
  }

  // Returns 'blocked' | 'hit' | 'ko' | null.
  takeHit(move, attacker, sounds) {
    if (this.state === 'ko') return null;
    const blocking = this.state === 'block' && this.onGround && this.facing === -attacker.facing;
    if (blocking) {
      const chip = move.kind === 'punch' ? 1 : 2;
      this.health = Math.max(0, this.health - chip);
      this.stateFrame = 0;
      this.state = 'block';
      this.x += attacker.facing * 4;
      if (sounds) sounds.block();
      return 'blocked';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.meter = Math.min(100, this.meter + 10);
    this.vx = attacker.facing * 6 * this.def.weight;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.attack = null;
      return 'ko';
    }
    this.state = 'hurt';
    this.stateFrame = 0;
    this.attack = null;
    this.hurtFrames = HITSTUN[move.kind] || 12;
    return 'hit';
  }

  // One fixed step of input. `input` carries the fighter's keys for this
  // frame; `foe` is the other fighter (for facing). Returns sound cues.
  step(input, foe) {
    if (this.state === 'ko') {
      this.koFall = Math.min(1, this.koFall + 0.06);
      return {};
    }
    if (this.state === 'win') {
      this.stateFrame++;
      return {};
    }
    this.stateFrame++;
    const cues = {};

    // Facing always follows the opponent while standing.
    if (this.onGround && this.state !== 'attack' && this.state !== 'hurt') {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    if (this.state === 'hurt') {
      this.x += this.vx;
      this.vx *= 0.8;
      if (this.stateFrame >= (this.hurtFrames || 12)) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      this.clampToStage();
      return cues;
    }

    if (this.state === 'attack' && this.attack) {
      this.attack.frame++;
      const move = MOVES[this.attack.kind];
      // GALE RUSH lunges forward during its active frames.
      if (this.attack.kind === 'special' && this.def.specialKind === 'dash') {
        if (this.attack.frame >= move.startup && this.attack.frame < move.startup + move.active) {
          this.x += this.facing * 9;
        }
      }
      if (this.attack.frame >= move.startup + move.active + move.recover) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.attack = null;
      }
      this.clampToStage();
      return cues;
    }

    // Blocking is held, not pressed: release returns to idle.
    if (this.state === 'block') {
      if (!input.block || !this.onGround) this.stopBlock();
      this.clampToStage();
      return cues;
    }

    // Grounded, free to act.
    if (input.block && this.onGround) {
      this.startBlock();
      return cues;
    }
    if (input.special) {
      if (this.startAttack('special')) cues.special = true;
      return cues;
    }
    if (input.kick) {
      if (this.startAttack('kick')) cues.attack = 'kick';
      return cues;
    }
    if (input.punch) {
      if (this.startAttack('punch')) cues.attack = 'punch';
      return cues;
    }
    if (input.jump && this.onGround) {
      if (this.jump()) cues.jump = true;
    }

    // Walk.
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0 && this.onGround) {
      this.x += dir * this.def.speed;
      this.state = 'walk';
      this.walkPhase += 0.22;
    } else if (this.onGround) {
      this.state = 'idle';
    }

    // Gravity and landing.
    if (!this.onGround) {
      this.vy += 0.85;
      this.y += this.vy;
      this.x += this.vx * 0.4;
      if (this.y >= FIELD.groundY) {
        this.y = FIELD.groundY;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
        this.state = 'idle';
        this.stateFrame = 0;
        cues.land = true;
      }
    }
    this.clampToStage();
    return cues;
  }

  clampToStage() {
    if (this.x < FIELD.wallLeft + this.width / 2) this.x = FIELD.wallLeft + this.width / 2;
    if (this.x > FIELD.wallRight - this.width / 2) this.x = FIELD.wallRight - this.width / 2;
    // Fighters cannot pass through each other.
    if (this._foe) {
      const minGap = (this.width + this._foe.width) / 2 + 4;
      const gap = this.x - this._foe.x;
      if (Math.abs(gap) < minGap) {
        this.x = this._foe.x + (gap >= 0 ? minGap : -minGap);
      }
    }
  }

  // The world sets this each step so clampToStage can keep bodies apart.
  setFoe(foe) {
    this._foe = foe;
  }

  reset(x, facing) {
    this.x = x;
    this.y = FIELD.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.blocking = false;
    this.onGround = true;
    this.koFall = 0;
  }

  win() {
    this.state = 'win';
    this.stateFrame = 0;
    this.attack = null;
  }
}
