// The match: two fighters, rounds, the timer, hit resolution, the CPU
// opponent and the juice (hitstop, screen shake, sparks, dust). One fixed
// step at a time. Phases: intro (ROUND n) -> fight -> roundEnd (KO / time)
// -> next round or matchEnd.
import { FIELD, ROUND, STEP, FIGHTER } from './config.js';
import { Fighter, STATE, rectsOverlap } from './fighters.js';
import { makeRng, intBetween, pick } from './random.js';

export const PHASE = {
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

/** A spark particle: bright, fast, falls with gravity. */
function spawnSpark(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color, kind: 'spark' };
}

/** A dust particle: slow, drifts up from the floor. */
function spawnDust(x, y, vx, life, size) {
  return { x, y, vx, vy: -30, life, maxLife: life, size, color: '#c9a06a', kind: 'dust' };
}

/**
 * The CPU brain: a simple, readable opponent. It closes distance, attacks in
 * range, sometimes blocks when the player winds up, and backs off when hurt.
 * Deterministic from the seeded rng, so scripted scenes replay exactly.
 */
export class Brain {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.plan = null; // { intent, until }
    this.nextThink = 0;
  }

  /** What to do when far away: walk in, hop in sometimes. */
  approach(intent, toward, roll) {
    intent[toward] = true;
    if (roll < 0.12) intent.jumpPressed = true;
  }

  /** What to do at kick range: step in, and kick when it feels right. */
  midRange(intent, toward, roll) {
    intent[toward] = true;
    if (roll < 0.3) intent.kickPressed = true;
  }

  /** What to do up close: mix punches, kicks, the odd block and a special. */
  closeRange(self, intent, roll) {
    if (self.meter >= FIGHTER.maxMeter && roll < 0.35) intent.specialPressed = true;
    else if (roll < 0.42) intent.punchPressed = true;
    else if (roll < 0.62) intent.kickPressed = true;
    else if (roll < 0.74) intent.block = true;
    else if (roll < 0.8) intent.jumpPressed = true;
  }

  think(self, foe, step) {
    if (step < this.nextThink && this.plan) return this.plan.intent;
    this.nextThink = step + intBetween(this.rng, 12, 30);
    const dist = Math.abs(foe.x - self.x);
    const toward = foe.x > self.x ? 'right' : 'left';
    const away = foe.x > self.x ? 'left' : 'right';
    const intent = { left: false, right: false, jump: false, jumpPressed: false, block: false, punchPressed: false, kickPressed: false, specialPressed: false };
    const roll = this.rng();
    if (self.health < 30 && roll < 0.25) {
      intent[away] = true; // hurt: back off and breathe
      this.plan = { intent, until: step + 20 };
      return intent;
    }
    if (dist > 150) {
      this.approach(intent, toward, roll);
    } else if (dist > 110) {
      this.midRange(intent, toward, roll);
    } else {
      this.closeRange(self, intent, roll);
    }
    // If the foe is mid-attack and close, sometimes shell up.
    if (foe.state === STATE.ATTACK && dist < 170 && this.rng() < 0.35) {
      intent.block = true;
      intent.punchPressed = false;
      intent.kickPressed = false;
    }
    this.plan = { intent, until: step + 12 };
    return intent;
  }
}

export class World {
  /**
   * @param {'cpu'|'versus'} mode
   * @param {number} seed
   */
  constructor(mode, seed) {
    this.mode = mode;
    this.seed = seed;
    this.rng = makeRng(seed);
    this.p1 = new Fighter('zephyr', 0);
    this.p2 = new Fighter('ember', 1);
    this.brain = new Brain(seed + 7);
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.timer = ROUND.time;
    this.stepCount = 0;
    this.hitstop = 0; // frozen steps after a hit lands
    this.shake = 0; // screen shake strength, decays
    this.sparks = [];
    this.dust = [];
    this.announce = 'ROUND 1'; // banner text the renderer shows
    this.winner = null; // the Fighter who took the match, once decided
    this.roundWinner = null;
    this.events = []; // sound cues, drained by main each step
  }

  resetMatch() {
    this.p1.reset(FIELD.width * 0.3);
    this.p2.reset(FIELD.width * 0.7);
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.timer = ROUND.time;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.announce = 'ROUND 1';
    this.winner = null;
    this.roundWinner = null;
    this.sparks = [];
    this.dust = [];
    this.hitstop = 0;
    this.shake = 0;
  }

  startRound() {
    this.p1.reset(FIELD.width * 0.3);
    this.p2.reset(FIELD.width * 0.7);
    this.timer = ROUND.time;
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.announce = `ROUND ${this.round}`;
    this.roundWinner = null;
    this.sparks = [];
    this.dust = [];
    this.hitstop = 0;
    this.shake = 0;
  }

  /** Push the two fighters apart when their bodies overlap. */
  separate() {
    const a = this.p1;
    const b = this.p2;
    const minDist = (a.width + b.width) / 2 - 6;
    const overlap = minDist - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
      const push = overlap / 2;
      const dir = a.x <= b.x ? -1 : 1;
      a.x = Math.max(70, a.x + dir * push);
      b.x = Math.min(FIELD.width - 70, b.x - dir * push);
    }
  }

  /** Keep a fighter inside the arena. */
  clamp(f) {
    f.x = Math.max(60, Math.min(FIELD.width - 60, f.x));
  }

  burstSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.4 + this.rng() * 0.8);
      this.sparks.push(spawnSpark(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, 0.28 + this.rng() * 0.22, 3 + this.rng() * 4, i % 3 === 0 ? '#ffffff' : color));
    }
  }

  burstDust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.dust.push(spawnDust(x + (this.rng() - 0.5) * 40, y, (this.rng() - 0.5) * 120, 0.4 + this.rng() * 0.3, 4 + this.rng() * 5));
    }
  }

  /** Resolve one attacker's hitbox against the defender this step. */
  resolveHit(attacker, defender) {
    const box = attacker.hitbox();
    if (!box || attacker.moveHitDone) return;
    if (!rectsOverlap(box, defender.hurtbox())) return;
    attacker.moveHitDone = true;
    const move = attacker.move;
    const result = defender.takeHit(move, attacker);
    const hx = defender.x - defender.facing * 20;
    const hy = defender.y - defender.height + 60;
    if (result === 'blocked') {
      this.burstSparks(hx, hy, '#9fd8ff', 6, 160);
      this.events.push('block');
      this.hitstop = 2;
    } else {
      this.burstSparks(hx, hy, attacker.def.color, 12, 320);
      this.events.push(move.name === 'special' ? 'specialHit' : move.name === 'kick' ? 'kick' : 'punch');
      this.hitstop = move.hitstop;
      this.shake = Math.max(this.shake, move.shake);
      attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meterGain);
      if (move.name === 'special') {
        this.burstDust(defender.x, FIELD.groundY, 10);
        this.shake = Math.max(this.shake, 8);
      }
    }
    if (result === 'ko') {
      this.events.push('ko');
      this.endRound(attacker);
    }
  }

  endRound(winner) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.setWin();
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.announce = winner.def.name + ' TAKES THE ROUND';
    if (winner.roundsWon >= ROUND.winsNeeded) {
      this.winner = winner;
    }
  }

  endRoundByTime() {
    if (this.p1.health === this.p2.health) {
      // A drawn round: nobody scores, replay it.
      this.announce = 'DRAW — ROUND AGAIN';
      this.phase = PHASE.ROUND_END;
      this.phaseTime = 0;
      this.roundWinner = null;
      return;
    }
    const winner = this.p1.health > this.p2.health ? this.p1 : this.p2;
    this.endRound(winner);
  }

  /** Age the particles one step. */
  ageParticles() {
    for (const s of this.sparks) {
      s.x += s.vx * STEP;
      s.y += s.vy * STEP;
      s.vy += 900 * STEP;
      s.life -= STEP;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const d of this.dust) {
      d.x += d.vx * STEP;
      d.y += d.vy * STEP;
      d.life -= STEP;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
  }

  /** The intro banner counts down to FIGHT. */
  runIntro() {
    if (this.phaseTime >= ROUND.introSeconds) {
      this.phase = PHASE.FIGHT;
      this.phaseTime = 0;
      this.announce = 'FIGHT!';
      this.events.push('bell');
    }
  }

  /** After a round ends, wait out the banner, then move on. */
  runRoundEnd() {
    if (this.phaseTime < ROUND.betweenSeconds) return;
    if (this.winner) {
      this.phase = PHASE.MATCH_END;
      this.phaseTime = 0;
      this.announce = `${this.winner.def.name} WINS`;
    } else if (this.roundWinner === null) {
      this.startRound(); // drawn round, replay it
    } else {
      this.round += 1;
      this.startRound();
    }
  }

  /** The fight itself: timer, both fighters, separation, hit resolution. */
  runFight(intents) {
    this.timer -= STEP;
    if (this.timer <= 0) {
      this.timer = 0;
      this.endRoundByTime();
      return;
    }
    const p2Intent = this.mode === 'cpu' ? this.brain.think(this.p2, this.p1, this.stepCount) : intents.p2;
    const cues1 = this.p1.step(intents.p1, this.p2);
    const cues2 = this.p2.step(p2Intent, this.p1);
    for (const c of cues1) this.events.push(c);
    for (const c of cues2) this.events.push(c);
    this.separate();
    this.clamp(this.p1);
    this.clamp(this.p2);
    this.resolveHit(this.p1, this.p2);
    this.resolveHit(this.p2, this.p1);
  }

  /**
   * One fixed step. `intents` is { p1, p2 } intents; in CPU mode p2's intent
   * is replaced by the brain. Returns nothing; sound cues land in this.events.
   */
  step(intents) {
    this.stepCount += 1;
    this.phaseTime += STEP;

    // Hitstop freezes the world (but the banner clock still runs).
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    this.shake *= 0.86;
    if (this.shake < 0.3) this.shake = 0;

    this.ageParticles();

    if (this.phase === PHASE.INTRO) {
      this.runIntro();
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      this.runRoundEnd();
      return;
    }
    if (this.phase === PHASE.MATCH_END) return;

    this.runFight(intents);
  }

  /** Drain this step's sound cues. */
  takeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
