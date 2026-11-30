// One fighter: its body, its state machine and its moves.
// A fighter is a point (x = centre, y = feet) plus a facing, a state and a
// move clock. States: idle, walk, jump, attack, block, hit, blockstun, ko, win.
// Attacks are data-driven from config.js: startup / active / recovery steps,
// range, damage, hitstun, knockback and hitstop. The world resolves the
// hitbox against the other fighter during the active frames.
import { FIELD, FIGHTER, MOVES, FIGHTERS } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  ATTACK: 'attack',
  BLOCK: 'block',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

/** Layer a fighter's per-move overrides onto the shared move table. */
function moveFor(def, kind) {
  const base = MOVES[kind];
  const over = def[kind] ?? {};
  return { ...base, ...over };
}

/** Do two rectangles overlap? */
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Fighter {
  /**
   * @param {string} defId 'zephyr' | 'ember'
   * @param {number} slot 0 = left fighter, 1 = right fighter
   */
  constructor(defId, slot) {
    this.def = FIGHTERS[defId];
    this.slot = slot;
    this.roundsWon = 0;
    this.reset(slot === 0 ? FIELD.width * 0.3 : FIELD.width * 0.7);
  }

  reset(x) {
    this.x = x;
    this.y = FIELD.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.slot === 0 ? 1 : -1;
    this.state = STATE.IDLE;
    this.stateTime = 0; // steps spent in this state
    this.move = null; // active move data, while attacking
    this.moveHitDone = false; // this attack already landed once
    this.health = FIGHTER.maxHealth;
    this.meter = 0;
    this.hitstun = 0;
    this.blockstun = 0;
    this.onGround = true;
    this.walkPhase = 0;
  }

  get width() {
    return FIGHTER.width;
  }

  get height() {
    return FIGHTER.height;
  }

  get alive() {
    return this.health > 0;
  }

  get isBlocking() {
    return this.state === STATE.BLOCK;
  }

  /** Can this fighter start a new action right now? */
  get actionable() {
    return this.state === STATE.IDLE || this.state === STATE.WALK || this.state === STATE.JUMP;
  }

  /** The hurtbox: a rectangle around the body, used by the opponent's hitbox. */
  hurtbox() {
    const h = this.state === STATE.KO ? 46 : this.height;
    const y = this.state === STATE.KO ? this.y - 46 : this.y - this.height;
    return { x: this.x - this.width / 2, y, w: this.width, h };
  }

  /** The attack hitbox while a move is in its active frames, else null. */
  hitbox() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    const t = this.stateTime;
    if (t < this.move.startup || t >= this.move.startup + this.move.active) return null;
    const reach = this.move.range;
    const x = this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - reach + 6;
    const y = this.y - this.height + 26;
    return { x, y, w: reach, h: 84 };
  }

  startMove(kind) {
    this.move = moveFor(this.def, kind);
    this.moveHitDone = false;
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    this.vx = 0;
    // A special spends the whole meter.
    if (kind === 'special') this.meter = 0;
  }

  startBlock() {
    this.state = STATE.BLOCK;
    this.stateTime = 0;
    this.vx = 0;
  }

  startJump() {
    this.vy = this.def.jumpVel;
    this.onGround = false;
    this.state = STATE.JUMP;
    this.stateTime = 0;
  }

  /** Apply a hit. Returns 'hit' | 'blocked' | 'ko'. */
  takeHit(move, attacker) {
    if (this.state === STATE.KO) return 'hit';
    // A block only counts when the defender faces the attacker.
    const blocked = this.isBlocking && this.facing !== attacker.facing;
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.state = STATE.BLOCKSTUN;
      this.stateTime = 0;
      this.blockstun = move.blockstun;
      this.vx = attacker.facing * move.knockback * 0.45;
      this.meter = Math.min(FIGHTER.maxMeter, this.meter + 4);
      return this.health <= 0 ? 'ko' : 'blocked';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.meter = Math.min(FIGHTER.maxMeter, this.meter + 5);
    this.state = STATE.HIT;
    this.stateTime = 0;
    this.hitstun = move.hitstun;
    this.vx = attacker.facing * move.knockback;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.vx = attacker.facing * 180;
      return 'ko';
    }
    return 'hit';
  }

  setWin() {
    this.state = STATE.WIN;
    this.stateTime = 0;
    this.vx = 0;
  }

  /** Ground movement: idle or walk, reading attacks, jumps and blocks first. */
  handleGround(intent, cues) {
    if (intent.specialPressed && this.meter >= FIGHTER.maxMeter) {
      this.startMove('special');
      cues.push('special');
      return;
    }
    if (intent.punchPressed) {
      this.startMove('punch');
      return;
    }
    if (intent.kickPressed) {
      this.startMove('kick');
      return;
    }
    if (intent.jumpPressed && this.onGround) {
      this.startJump();
      cues.push('jump');
      return;
    }
    if (intent.block) {
      this.startBlock();
      return;
    }
    const dir = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
    if (dir !== 0) {
      this.state = STATE.WALK;
      this.vx = dir * this.def.walkSpeed;
      this.walkPhase += 0.22;
    } else {
      this.state = STATE.IDLE;
      this.vx = 0;
    }
  }

  /** In the air: air control, and air attacks use the same moves. */
  handleAir(intent) {
    if (intent.punchPressed || intent.kickPressed) {
      const kind = intent.kickPressed ? 'kick' : 'punch';
      this.startMove(kind);
      return;
    }
    const dir = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
    this.vx = dir * this.def.walkSpeed * 0.85;
  }

  /** Mid-attack: Zephyr's special dashes forward during its startup. */
  handleAttack() {
    const total = this.move.startup + this.move.active + this.move.recovery;
    if (this.move.name === 'special' && this.def.id === 'zephyr' && this.stateTime <= this.move.startup) {
      this.vx = this.facing * 720;
    }
    if (this.stateTime >= total) {
      this.move = null;
      this.state = this.onGround ? STATE.IDLE : STATE.JUMP;
      this.stateTime = 0;
      this.vx = 0;
    }
  }

  /** Holding block: release the key to drop the guard. */
  handleBlock(intent) {
    if (!intent.block) {
      this.state = STATE.IDLE;
      this.stateTime = 0;
    }
  }

  /** A timed stun state: count it down, then go idle. */
  handleStun(limit) {
    if (this.stateTime >= limit) {
      this.state = STATE.IDLE;
      this.stateTime = 0;
      this.vx = 0;
    }
  }

  /** Gravity, landing, ground friction and the final position update. */
  applyPhysics() {
    if (!this.onGround || this.state === STATE.JUMP) {
      this.vy += FIGHTER.gravity * (1 / 60);
      this.y += this.vy * (1 / 60);
      if (this.y >= FIELD.groundY) {
        this.y = FIELD.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) {
          this.state = STATE.IDLE;
          this.stateTime = 0;
        }
      }
    }
    if (this.onGround && this.state !== STATE.WALK) {
      this.vx *= 0.82;
      if (Math.abs(this.vx) < 8) this.vx = 0;
    }
    this.x += this.vx * (1 / 60);
  }

  /**
   * One fixed step of the fighter's own state machine.
   * `intent` is the player's (or AI's) wishes this step; `foe` is the other
   * fighter, used only to decide which way to face. Returns sound cues the
   * world should play.
   */
  step(intent, foe) {
    const cues = [];
    this.stateTime += 1;

    // Face the opponent whenever free to act.
    if (this.actionable || this.state === STATE.IDLE || this.state === STATE.WALK) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case STATE.IDLE:
      case STATE.WALK:
        this.handleGround(intent, cues);
        break;
      case STATE.JUMP:
        this.handleAir(intent);
        break;
      case STATE.ATTACK:
        this.handleAttack();
        break;
      case STATE.BLOCK:
        this.handleBlock(intent);
        break;
      case STATE.HIT:
        this.handleStun(this.hitstun);
        break;
      case STATE.BLOCKSTUN:
        this.handleStun(this.blockstun);
        break;
      case STATE.KO:
      case STATE.WIN:
        break;
      default:
        break;
    }

    this.applyPhysics();
    return cues;
  }
}
