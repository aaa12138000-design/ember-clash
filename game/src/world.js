// Ember Clash — the Match: rounds, timer, hit resolution, particles, screen
// shake, hitstop and the CPU brain. The world owns both fighters and steps
// them on a fixed 60 Hz clock; rendering only reads what the world holds.

import { FIELD, MATCH, MOVES, FIGHTERS } from './config.js';
import { Fighter } from './fighters.js';
import { makeRng } from './random.js';

const FRAMES_PER_SECOND = 60;

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color, kind) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.kind = kind; // 'spark' | 'dust' | 'streak' | 'debris'
  }

  step() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.kind === 'debris' ? 0.5 : 0.02;
    this.vx *= 0.96;
    this.life--;
  }

  get alpha() {
    return Math.max(0, this.life / this.maxLife);
  }
}

// The CPU brain: a small seeded decision maker. Every few frames it picks a
// plan from the distance and the opponent's state, then feeds keys to its
// fighter exactly like a human would.
export class CpuBrain {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.plan = 'approach';
    this.planFrames = 0;
    this.thinkEvery = 12;
  }

  // Returns an input object {left, right, jump, block, punch, kick, special}.
  decide(self, foe) {
    const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    if (self.state === 'ko' || foe.state === 'ko') return input;
    this.planFrames--;
    const dist = Math.abs(foe.x - self.x);
    const toward = foe.x > self.x ? 'right' : 'left';
    const away = foe.x > self.x ? 'left' : 'right';
    const foeAttacking = foe.state === 'attack' && foe.attack && foe.attack.frame < 10;

    if (this.planFrames <= 0) {
      this.planFrames = this.thinkEvery + this.rng.int(0, 8);
      const roll = this.rng.next();
      if (foeAttacking && this.rng.chance(0.55)) this.plan = 'block';
      else if (self.meter >= 100 && dist < 190 && this.rng.chance(0.7)) this.plan = 'special';
      else if (dist < 120 && roll < 0.55) this.plan = this.rng.chance(0.5) ? 'punch' : 'kick';
      else if (dist < 120 && roll < 0.7) this.plan = 'block';
      else if (dist > 320) this.plan = 'approach';
      else if (roll < 0.12) this.plan = 'jump';
      else if (roll < 0.2) this.plan = 'retreat';
      else this.plan = 'approach';
    }

    if (this.plan === 'approach') input[toward] = true;
    else if (this.plan === 'retreat') input[away] = true;
    else if (this.plan === 'block') input.block = true;
    else if (this.plan === 'jump') {
      input[toward] = true;
      input.jump = true;
    } else if (this.plan === 'punch') input.punch = true;
    else if (this.plan === 'kick') input.kick = true;
    else if (this.plan === 'special') input.special = true;
    return input;
  }
}

export class Match {
  constructor(mode, seed) {
    this.mode = mode; // 'cpu' | 'versus'
    this.rng = makeRng(seed);
    this.p1 = new Fighter(FIGHTERS.zephyr, 420, 1);
    this.p2 = new Fighter(FIGHTERS.ember, 860, -1);
    this.p1.setFoe(this.p2);
    this.p2.setFoe(this.p1);
    this.round = 1;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.timerFrames = MATCH.roundSeconds * FRAMES_PER_SECOND;
    this.winner = null;
    this.roundWinner = null;
    this.particles = [];
    this.hitstop = 0;
    this.trauma = 0;
    this.banner = '';
    this.cpu = new CpuBrain(seed + 77);
    this.frame = 0;
  }

  get screenShake() {
    return this.trauma * this.trauma * 14;
  }

  resetRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.timerFrames = MATCH.roundSeconds * FRAMES_PER_SECOND;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.roundWinner = null;
    this.particles = [];
    this.hitstop = 0;
    this.trauma = 0;
  }

  startMatch() {
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.winner = null;
    this.resetRound();
  }

  // One fixed step. `inputs` is { p1, p2 } key objects; the CPU fills p2 in
  // cpu mode. `sounds` is a SoundBank (may be null in shot mode).
  step(inputs, sounds) {
    this.frame++;
    if (this.hitstop > 0) {
      this.hitstop--;
      this.updateParticles();
      return;
    }

    if (this.phase === 'intro') {
      this.phaseFrame++;
      if (this.phaseFrame === 1 && sounds) sounds.bell();
      if (this.phaseFrame >= MATCH.introFrames) {
        this.phase = 'fight';
        this.phaseFrame = 0;
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseFrame++;
      this.updateParticles();
      this.trauma = Math.max(0, this.trauma - 0.02);
      if (this.phaseFrame >= MATCH.roundEndFrames) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
        } else {
          this.round++;
          this.resetRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.phaseFrame++;
      this.updateParticles();
      return;
    }

    // --- fight phase ---
    this.timerFrames--;
    if (this.timerFrames <= 0) {
      this.endRoundByTime(sounds);
      return;
    }

    const p2input = this.mode === 'cpu' ? this.cpu.decide(this.p2, this.p1) : inputs.p2;
    const c1 = this.p1.step(inputs.p1, this.p2);
    const c2 = this.p2.step(p2input, this.p1);
    this.playCues(c1, this.p1, sounds);
    this.playCues(c2, this.p2, sounds);

    // Hit resolution: each attacker's live hitbox against the other's body.
    this.resolveHit(this.p1, this.p2, sounds);
    this.resolveHit(this.p2, this.p1, sounds);

    this.updateParticles();
    this.trauma = Math.max(0, this.trauma - 0.03);
  }

  playCues(cues, fighter, sounds) {
    if (!sounds) return;
    if (cues.jump) sounds.jump();
    if (cues.land) sounds.land();
    if (cues.attack === 'punch' || cues.attack === 'kick') sounds.whiff();
    if (cues.special) {
      if (fighter.def.specialKind === 'dash') sounds.galeRush();
      else sounds.quakeSlam();
    }
  }

  resolveHit(attacker, defender, sounds) {
    if (!attacker.attack || attacker.attack.hasHit) return;
    const box = attacker.hitbox();
    if (!box) return;
    if (!boxesOverlap(box, defender.hurtbox())) return;
    attacker.attack.hasHit = true;
    const move = MOVES[attacker.attack.kind];
    const result = defender.takeHit(
      { kind: attacker.attack.kind, damage: attacker.attack.kind === 'kick' ? attacker.def.kickDamage : move.damage },
      attacker,
      sounds,
    );
    if (result === null) return;
    attacker.meter = Math.min(100, attacker.meter + move.meter);
    const hx = defender.x - defender.facing * 10;
    const hy = defender.y - defender.height * 0.62;
    if (result === 'blocked') {
      this.spawnSparks(hx, hy, '#cfe8ff', 6);
      return;
    }
    // A clean hit: freeze, shake, sparks, and a sound that matches the move.
    this.hitstop = move.hitstop;
    this.trauma = Math.min(1, this.trauma + move.shake / 14);
    this.spawnSparks(hx, hy, attacker.def.color, attacker.attack.kind === 'special' ? 26 : 14);
    if (attacker.attack.kind === 'special' && attacker.def.specialKind === 'dash') {
      this.spawnStreaks(attacker);
    }
    if (attacker.attack.kind === 'special' && attacker.def.specialKind === 'slam') {
      this.spawnDebris(defender.x, FIELD.groundY);
      this.trauma = 1;
    }
    if (sounds) {
      if (attacker.attack.kind === 'punch') sounds.punch();
      else if (attacker.attack.kind === 'kick') sounds.kick();
    }
    if (result === 'ko') {
      if (sounds) sounds.ko();
      this.endRound(attacker, sounds);
    }
  }

  endRoundByTime(sounds) {
    if (this.p1.health === this.p2.health) {
      // A drawn round is replayed: nobody takes it.
      this.roundWinner = null;
      this.phase = 'roundEnd';
      this.phaseFrame = 0;
      this.banner = 'DRAW';
      return;
    }
    const winner = this.p1.health > this.p2.health ? this.p1 : this.p2;
    this.endRound(winner, sounds, false);
  }

  endRound(winner, sounds, byKo = true) {
    const loser = winner === this.p1 ? this.p2 : this.p1;
    winner.roundsWon++;
    this.roundWinner = winner;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.banner = byKo ? 'K.O.' : 'TIME';
    if (byKo) {
      loser.state = 'ko';
      loser.stateFrame = 0;
    }
    if (winner.roundsWon >= MATCH.roundsToWin) {
      this.winner = winner;
      winner.win();
    }
    if (sounds) sounds.bell();
  }

  spawnSparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(2, 8);
      this.particles.push(
        new Particle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 1, this.rng.int(8, 18), this.rng.range(2, 5), color, 'spark'),
      );
    }
  }

  spawnStreaks(attacker) {
    for (let i = 0; i < 10; i++) {
      this.particles.push(
        new Particle(
          attacker.x - attacker.facing * this.rng.range(0, 120),
          attacker.y - this.rng.range(20, attacker.height),
          -attacker.facing * this.rng.range(6, 14),
          this.rng.range(-1, 1),
          this.rng.int(10, 20),
          this.rng.range(2, 4),
          attacker.def.light,
          'streak',
        ),
      );
    }
  }

  spawnDebris(x, groundY) {
    for (let i = 0; i < 16; i++) {
      this.particles.push(
        new Particle(
          x + this.rng.range(-50, 50),
          groundY - 4,
          this.rng.range(-4, 4),
          this.rng.range(-9, -3),
          this.rng.int(14, 26),
          this.rng.range(3, 7),
          this.rng.pick(['#8a6a4a', '#c9a06a', '#5d4630']),
          'debris',
        ),
      );
    }
    // Dust ring along the floor.
    for (let i = 0; i < 10; i++) {
      this.particles.push(
        new Particle(
          x + this.rng.range(-90, 90),
          groundY - 2,
          this.rng.range(-2, 2),
          this.rng.range(-1.5, -0.2),
          this.rng.int(16, 28),
          this.rng.range(4, 9),
          'rgba(200,180,150,0.7)',
          'dust',
        ),
      );
    }
  }

  spawnDust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push(
        new Particle(
          x + this.rng.range(-14, 14),
          y - this.rng.range(0, 6),
          this.rng.range(-1, 1),
          this.rng.range(-1, -0.2),
          this.rng.int(10, 20),
          this.rng.range(3, 7),
          'rgba(200,180,150,0.6)',
          'dust',
        ),
      );
    }
  }

  updateParticles() {
    for (const p of this.particles) p.step();
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < FIELD.groundY + 30);
  }

  get secondsLeft() {
    return Math.max(0, Math.ceil(this.timerFrames / FRAMES_PER_SECOND));
  }
}
