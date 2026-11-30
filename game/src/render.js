// All canvas drawing: the night-dojo stage, the two fighters, the HUD, the
// title and winner screens, and the hit sparks and dust. The renderer only
// reads the world; it never changes it. The logical field is 1280x720 and is
// scaled to fit the canvas, so the game looks the same at any window size.
import { FIELD, PALETTE, FONT, DISPLAY_FONT, FIGHTER, ROUND } from './config.js';
import { STATE } from './fighters.js';
import { PHASE } from './world.js';

export const SCREEN = {
  TITLE: 'title',
  PLAY: 'play',
  OVER: 'over',
};

/** A health bar that remembers the last value, so damage drains as a white trail. */
export class HealthTrail {
  constructor() {
    this.shown = FIGHTER.maxHealth;
  }

  update(health) {
    if (health < this.shown) this.shown = Math.max(health, this.shown - 0.55);
    else this.shown = health;
  }
}

/** A rounded-rectangle path, ready to fill or stroke. */
function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The moon and its halo, with craters. */
function paintMoon(ctx) {
  ctx.save();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1050, 130, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 176, 0.18)';
  ctx.beginPath();
  ctx.arc(1050, 130, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 170, 120, 0.5)';
  ctx.beginPath();
  ctx.arc(1032, 116, 10, 0, Math.PI * 2);
  ctx.arc(1068, 148, 14, 0, Math.PI * 2);
  ctx.arc(1058, 108, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Two ridges of mountains against the sky. */
function paintRidges(ctx) {
  ctx.save();
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 300);
  ctx.lineTo(360, 440);
  ctx.lineTo(540, 280);
  ctx.lineTo(760, 460);
  ctx.lineTo(980, 310);
  ctx.lineTo(1280, 470);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(220, 400);
  ctx.lineTo(470, 520);
  ctx.lineTo(700, 390);
  ctx.lineTo(950, 520);
  ctx.lineTo(1280, 420);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The dojo: back wall, beams, three paper lanterns and the wooden floor. */
function paintDojo(ctx) {
  ctx.fillStyle = PALETTE.dojoWall;
  ctx.fillRect(0, 470, FIELD.width, 142);
  ctx.fillStyle = PALETTE.dojoBeam;
  ctx.fillRect(0, 470, FIELD.width, 12);
  for (let x = 60; x < FIELD.width; x += 200) ctx.fillRect(x, 482, 14, 130);
  // Paper lanterns.
  for (const x of [150, 640, 1130]) {
    ctx.save();
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.beginPath();
    ctx.arc(x, 540, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.ellipse(x, 540, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 60, 0, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 18, 528);
    ctx.lineTo(x + 18, 528);
    ctx.moveTo(x - 20, 540);
    ctx.lineTo(x + 20, 540);
    ctx.moveTo(x - 18, 552);
    ctx.lineTo(x + 18, 552);
    ctx.stroke();
    ctx.restore();
  }
  // Wooden floor.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.floorDark;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  for (let x = 80; x < FIELD.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 6);
    ctx.lineTo(x - 24, FIELD.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY + 54);
  ctx.lineTo(FIELD.width, FIELD.groundY + 54);
  ctx.stroke();
}

/**
 * The pose numbers a fighter's drawing is built from, in local space where
 * the fighter faces right and (0, 0) is the feet.
 */
function poseFor(f) {
  const bob = f.state === STATE.IDLE ? Math.sin(f.stateTime * 0.09) * 3 : 0;
  const swing = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 12 : 0;
  const isEmber = f.def.id === 'ember';
  return {
    hipY: -72 + bob,
    shoulderY: -118 + bob,
    headY: -136 + bob,
    isEmber,
    bulk: isEmber ? 1.18 : 1,
    legColor: isEmber ? '#5c2d12' : '#123a44',
    skin: isEmber ? '#e8b48a' : '#f0c8a0',
    swing,
  };
}

/** Back leg and back arm, both behind the torso. */
function paintBackLimbs(ctx, f, p) {
  ctx.strokeStyle = p.legColor;
  ctx.lineWidth = 13 * p.bulk;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, p.hipY);
  if (f.state === STATE.JUMP) ctx.lineTo(-14, p.hipY + 44);
  else ctx.lineTo(-16 - p.swing * 0.4, 0);
  ctx.stroke();
  ctx.strokeStyle = f.def.dark;
  ctx.lineWidth = 11 * p.bulk;
  ctx.beginPath();
  ctx.moveTo(0, p.shoulderY + 8);
  ctx.lineTo(-22, p.shoulderY + 34);
  ctx.stroke();
}

/** Torso, sash, belt knot, head, hair/headband and eye. */
function paintBody(ctx, f, p) {
  ctx.fillStyle = f.def.color;
  roundedPath(ctx, -24 * p.bulk, p.shoulderY - 6, 48 * p.bulk, 58, 10);
  ctx.fill();
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(-24 * p.bulk, p.shoulderY + 34, 48 * p.bulk, 8);
  ctx.fillStyle = f.def.dark;
  ctx.fillRect(14 * p.bulk, p.shoulderY + 34, 10, 8);

  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(6, p.headY, 17, 0, Math.PI * 2);
  ctx.fill();
  if (p.isEmber) {
    // Spiky hair.
    ctx.fillStyle = '#ff5a1f';
    ctx.beginPath();
    ctx.moveTo(-10, p.headY - 8);
    ctx.lineTo(-2, p.headY - 30);
    ctx.lineTo(6, p.headY - 14);
    ctx.lineTo(14, p.headY - 30);
    ctx.lineTo(20, p.headY - 10);
    ctx.lineTo(22, p.headY - 2);
    ctx.lineTo(-10, p.headY - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Headband with flowing tails.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-12, p.headY - 12, 36, 6);
    const flutter = Math.sin(f.stateTime * 0.2) * 6;
    ctx.beginPath();
    ctx.moveTo(-12, p.headY - 10);
    ctx.lineTo(-38, p.headY - 18 + flutter);
    ctx.lineTo(-38, p.headY - 6 + flutter);
    ctx.lineTo(-12, p.headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d5c57';
    ctx.beginPath();
    ctx.arc(6, p.headY - 4, 16, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = '#1c1220';
  ctx.beginPath();
  ctx.arc(14, p.headY - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Front arm and front leg, posed by state. Returns the fist position, used
 * for the fist dot below.
 */
function paintFrontLimbs(ctx, f, p) {
  const move = f.move;
  const attackT = f.state === STATE.ATTACK && move ? f.stateTime : -1;
  const inActive = attackT >= move?.startup && attackT < (move?.startup ?? 0) + (move?.active ?? 0);
  const extend = f.state === STATE.ATTACK && move
    ? Math.min(1, Math.max(0, (attackT - move.startup + 2) / 3))
    : 0;
  ctx.strokeStyle = p.skin;
  ctx.lineWidth = 11 * p.bulk;
  ctx.beginPath();
  ctx.moveTo(0, p.shoulderY + 8);
  if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) {
    // Guard up in front of the face.
    ctx.lineTo(30, p.shoulderY - 6);
    ctx.lineTo(26, p.shoulderY + 26);
  } else if (f.state === STATE.ATTACK && move?.name === 'punch') {
    ctx.lineTo(14 + extend * 56, p.shoulderY + 10);
  } else if (f.state === STATE.ATTACK && move?.name === 'special') {
    ctx.lineTo(16 + extend * 66, p.shoulderY - 4);
  } else if (f.state === STATE.HIT) {
    ctx.lineTo(-26, p.shoulderY - 10);
  } else if (f.state === STATE.WIN) {
    ctx.lineTo(26, p.shoulderY - 34); // fist raised
  } else {
    ctx.lineTo(20 + Math.sin(f.stateTime * 0.09) * 3, p.shoulderY + 32);
  }
  ctx.stroke();
  // Fist.
  const fistX = f.state === STATE.ATTACK && move ? 14 + extend * 56 + (move.name === 'special' ? 10 : 0) : 20;
  if (f.state !== STATE.BLOCK && f.state !== STATE.BLOCKSTUN) {
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(f.state === STATE.WIN ? 26 : fistX, f.state === STATE.WIN ? p.shoulderY - 34 : p.shoulderY + 10, 8 * p.bulk, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front leg.
  ctx.strokeStyle = p.legColor;
  ctx.lineWidth = 13 * p.bulk;
  ctx.beginPath();
  ctx.moveTo(0, p.hipY);
  if (f.state === STATE.JUMP) ctx.lineTo(18, p.hipY + 38);
  else if (f.state === STATE.ATTACK && move?.name === 'kick') ctx.lineTo(18 + extend * 78, p.hipY + 8);
  else if (f.state === STATE.ATTACK && move?.name === 'special' && p.isEmber) ctx.lineTo(10, p.hipY + 30); // slam crouch
  else ctx.lineTo(16 + p.swing * 0.4, 0);
  ctx.stroke();

  // Special aura, while the special is in its active frames.
  if (f.state === STATE.ATTACK && move?.name === 'special' && inActive) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = f.def.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(10, -80, 54 + Math.sin(f.stateTime * 0.8) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Block shimmer.
  if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(18, -84, 52, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.restore();
  }
}

/** Draw one fighter. All poses are drawn facing right in local space. */
function paintFighter(ctx, f) {
  const p = poseFor(f);
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.state === STATE.KO) {
    // Lying flat, head toward the side they fell from.
    ctx.rotate(-Math.PI / 2);
    ctx.translate(0, 6);
  }
  // Drop shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  paintBackLimbs(ctx, f, p);
  paintBody(ctx, f, p);
  paintFrontLimbs(ctx, f, p);
  ctx.restore();
}

/** One health bar: a dark shell, a white draining trail, the green/red fill. */
function paintHealthBar(ctx, x, y, w, fighter, trail, alignRight) {
  const frac = Math.max(0, fighter.health / FIGHTER.maxHealth);
  const trailFrac = Math.max(0, trail.shown / FIGHTER.maxHealth);
  ctx.save();
  ctx.fillStyle = PALETTE.healthBack;
  roundedPath(ctx, x, y, w, 22, 6);
  ctx.fill();
  const barX = alignRight ? x + w * (1 - trailFrac) : x;
  ctx.fillStyle = PALETTE.healthChip;
  roundedPath(ctx, barX, y + 2, w * trailFrac - 4 < 0 ? 0 : w * trailFrac, 18, 5);
  ctx.fill();
  const hx = alignRight ? x + w * (1 - frac) : x;
  ctx.fillStyle = frac < 0.3 ? PALETTE.healthLow : PALETTE.health;
  roundedPath(ctx, hx, y + 2, Math.max(0, w * frac - 4), 18, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  roundedPath(ctx, x, y, w, 22, 6);
  ctx.stroke();
  ctx.restore();
}

/** One special meter, with a SPECIAL READY label when full. */
function paintMeter(ctx, x, y, w, fighter, alignRight) {
  const frac = fighter.meter / FIGHTER.maxMeter;
  const ready = frac >= 1;
  ctx.save();
  ctx.fillStyle = PALETTE.meterBack;
  roundedPath(ctx, x, y, w, 12, 6);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = ready ? '#fff3a0' : PALETTE.meter;
    const mx = alignRight ? x + w * (1 - frac) : x;
    roundedPath(ctx, mx, y + 2, Math.max(0, w * frac - 4), 8, 4);
    ctx.fill();
  }
  if (ready) {
    ctx.fillStyle = '#fff3a0';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', alignRight ? x + w : x, y - 6);
  }
  ctx.restore();
}

/** Round-win pips: filled dots for rounds won, hollow for the rest. */
function paintPips(ctx, cx, y, wins, color) {
  for (let i = 0; i < ROUND.winsNeeded; i += 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + (i - (ROUND.winsNeeded - 1) / 2) * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** The HUD: names, health bars, round pips, timer, meters and the mode tag. */
function paintHud(ctx, world, trails) {
  const f1 = world.p1;
  const f2 = world.p2;
  ctx.save();
  // Names.
  ctx.font = `bold 22px ${DISPLAY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = f1.def.color;
  ctx.fillText(f1.def.name, 40, 48);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(f1.def.title, 40, 68);
  ctx.font = `bold 22px ${DISPLAY_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = f2.def.color;
  ctx.fillText(f2.def.name, FIELD.width - 40, 48);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(f2.def.title, FIELD.width - 40, 68);
  // Health bars.
  paintHealthBar(ctx, 40, 78, 480, f1, trails.p1, false);
  paintHealthBar(ctx, FIELD.width - 520, 78, 480, f2, trails.p2, true);
  // Round pips.
  paintPips(ctx, 300, 118, f1.roundsWon, f1.def.color);
  paintPips(ctx, FIELD.width - 300, 118, f2.roundsWon, f2.def.color);
  // Timer.
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.timer;
  ctx.font = `bold 34px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(world.timer)), FIELD.width / 2, 64);
  ctx.textBaseline = 'alphabetic';
  // Meters.
  paintMeter(ctx, 40, 112, 240, f1, false);
  paintMeter(ctx, FIELD.width - 280, 112, 240, f2, true);
  // Mode tag.
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(world.mode === 'cpu' ? '1P vs CPU' : '2P LOCAL VERSUS', FIELD.width / 2, 118);
  ctx.restore();
}

/** A big centre banner with an optional smaller line under it. */
function paintBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color ?? PALETTE.text;
  ctx.font = `bold 84px ${DISPLAY_FONT}`;
  ctx.fillText(text, FIELD.width / 2, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(sub, FIELD.width / 2, 380);
  }
  ctx.restore();
}

/** The title screen: logo, tagline, two mode cards and the control lines. */
function paintTitle(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 96px ${DISPLAY_FONT}`;
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER CLASH', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = `22px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Two fighters. One dojo. Best of three rounds.', FIELD.width / 2, 296);
  // Mode cards.
  const cards = [
    { key: '1', title: '1P vs CPU', sub: 'Zephyr vs Ember, computer-run' },
    { key: '2', title: '2P LOCAL', sub: 'Share the keyboard, settle it' },
  ];
  cards.forEach((card, i) => {
    const x = FIELD.width / 2 - 340 + i * 360;
    const y = 350;
    ctx.fillStyle = PALETTE.panel;
    roundedPath(ctx, x, y, 320, 110, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundedPath(ctx, x, y, 320, 110, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`press ${card.key}`, FIELD.width / 2 - 180 + i * 360, y + 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${DISPLAY_FONT}`;
    ctx.fillText(card.title, FIELD.width / 2 - 180 + i * 360, y + 70);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(card.sub, FIELD.width / 2 - 180 + i * 360, y + 96);
  });
  // A dark panel behind the control lines so they stay readable where the
  // middle lantern's glow sits behind them.
  ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
  roundedPath(ctx, FIELD.width / 2 - 350, 490, 700, 102, 12);
  ctx.fill();
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', FIELD.width / 2, 510);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', FIELD.width / 2, 536);
  ctx.fillText('M mute · click a card or press 1 / 2 to begin', FIELD.width / 2, 572);
  ctx.restore();
}

/** The winner screen: who took the dojo, and how to play again. */
function paintOver(ctx, world) {
  const w = world.winner;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = w ? w.def.color : PALETTE.text;
  ctx.font = `bold 88px ${DISPLAY_FONT}`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText(w ? `${w.def.name} WINS` : 'DRAW', FIELD.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText(w ? `${w.def.title} takes the dojo, ${w.roundsWon} rounds to ${w === world.p1 ? world.p2.roundsWon : world.p1.roundsWon}.` : 'Nobody takes the dojo this time.', FIELD.width / 2, 352);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('press R for a rematch · press T for the title screen', FIELD.width / 2, 404);
  ctx.restore();
}

/** Draw the whole scene for a screen: 'title' | 'play' | 'over'. */
export function draw(ctx, screen, world, trails) {
  ctx.save();
  // Screen shake, from the world's decaying shake value.
  if (world && world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.dojoWall);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  paintMoon(ctx);
  paintRidges(ctx);
  paintDojo(ctx);

  if (screen === SCREEN.TITLE) {
    paintTitle(ctx);
    ctx.restore();
    return;
  }
  if (!world) {
    ctx.restore();
    return;
  }

  // Particles under the fighters.
  for (const d of world.dust) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.6;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  paintFighter(ctx, world.p1);
  paintFighter(ctx, world.p2);
  // Sparks on top.
  for (const s of world.sparks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  paintHud(ctx, world, trails);

  // Banners.
  if (world.phase === PHASE.INTRO) {
    paintBanner(ctx, world.announce, `first to ${ROUND.winsNeeded} rounds`);
  } else if (world.phase === PHASE.FIGHT && world.phaseTime < ROUND.fightSeconds) {
    paintBanner(ctx, 'FIGHT!');
  } else if (world.phase === PHASE.ROUND_END) {
    if (world.roundWinner) paintBanner(ctx, 'K.O.!', world.announce, world.roundWinner.def.color);
    else paintBanner(ctx, 'DRAW', world.announce);
  }

  if (screen === SCREEN.OVER) paintOver(ctx, world);
  ctx.restore();
}
