// Ember Clash — everything the eye sees, drawn on one canvas: the night dojo,
// the two fighters, the HUD, the particles and the screens. Rendering never
// changes the world; it only reads it.

import { FIELD, STAGE } from './config.js';
import { makeRng } from './random.js';

// Fixed star field so the sky never flickers between frames.
const starRng = makeRng(0x5EED);
const STARS = Array.from({ length: STAGE.stars }, () => ({
  x: starRng.range(0, FIELD.width),
  y: starRng.range(0, 300),
  r: starRng.range(0.6, 2),
  tw: starRng.range(0, Math.PI * 2),
}));

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";
const DISPLAY = "'Arial Black', 'Trebuchet MS', sans-serif";

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, dark) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRectPath(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = dark;
  roundRectPath(ctx, x, y, w, h, 5);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRectPath(ctx, x, y, Math.max(8, w * frac), h, 5);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- the stage

function drawSky(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, '#0a0e2a');
  sky.addColorStop(0.55, '#1c2450');
  sky.addColorStop(1, '#453051');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
  // Stars, gently twinkling.
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(frame / 55 + s.tw));
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with a soft halo.
  const m = STAGE.moon;
  const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.4, m.x, m.y, m.r * 2.2);
  halo.addColorStop(0, 'rgba(255,244,200,0.35)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(m.x - m.r * 2.2, m.y - m.r * 2.2, m.r * 4.4, m.r * 4.4);
  ctx.fillStyle = '#fdf3c8';
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,180,130,0.5)';
  ctx.beginPath();
  ctx.arc(m.x - 16, m.y - 10, 10, 0, Math.PI * 2);
  ctx.arc(m.x + 14, m.y + 16, 13, 0, Math.PI * 2);
  ctx.arc(m.x + 20, m.y - 18, 7, 0, Math.PI * 2);
  ctx.fill();
  // Two ridges of mountains.
  ctx.fillStyle = '#141b3d';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, 420 - 60 * Math.abs(Math.sin(x * 0.008 + 1.2)));
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0e1330';
  ctx.beginPath();
  ctx.moveTo(0, 480);
  for (let x = 0; x <= FIELD.width; x += 70) ctx.lineTo(x, 480 - 46 * Math.abs(Math.sin(x * 0.011 + 4)));
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
}

function drawDojo(ctx, frame) {
  // Back wall: warm dark panels under a roof beam.
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(0, 330, FIELD.width, FIELD.groundY - 330);
  ctx.fillStyle = '#3a2818';
  for (let x = 0; x < FIELD.width; x += 160) ctx.fillRect(x, 330, 6, FIELD.groundY - 330);
  ctx.fillStyle = '#1d130b';
  ctx.fillRect(0, 322, FIELD.width, 14);
  // Paper lanterns with a warm, dim glow.
  for (const lamp of STAGE.lanterns) {
    const flicker = 0.85 + 0.15 * Math.sin(frame / 28 + lamp.x);
    const glow = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, lamp.r * 2.4);
    glow.addColorStop(0, `rgba(255,190,90,${0.28 * flicker})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lamp.x - lamp.r * 2.4, lamp.y - lamp.r * 2.4, lamp.r * 4.8, lamp.r * 4.8);
    ctx.strokeStyle = '#1a120a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y - lamp.r - 52);
    ctx.lineTo(lamp.x, lamp.y - lamp.r);
    ctx.stroke();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.ellipse(lamp.x, lamp.y, lamp.r * 0.62, lamp.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(lamp.x, lamp.y, lamp.r * 0.42, lamp.r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(lamp.x, lamp.y, lamp.r * 0.62, lamp.r * (0.55 + 0.2 * Math.abs(i)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a3c08';
    ctx.fillRect(lamp.x - 8, lamp.y + lamp.r - 2, 16, 6);
    ctx.fillRect(lamp.x - 8, lamp.y - lamp.r - 4, 16, 6);
  }
  // Wooden floor: planks with a soft sheen and a centre line.
  const floor = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
  floor.addColorStop(0, '#6b4a2c');
  floor.addColorStop(1, '#4a3018');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = FIELD.groundY + 18; y < FIELD.height; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,160,0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY + 2);
  ctx.lineTo(FIELD.width, FIELD.groundY + 2);
  ctx.stroke();
}

// ---------------------------------------------------------------- the fighters

// Draws one fighter at its position, facing `facing` (1 right, -1 left).
// Limbs are thick round-capped strokes; the pose comes from the fighter's
// state and frame, so a punch, a kick and a block all read at a glance.
function drawFighter(ctx, f) {
  const d = f.def;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(f.stateFrame / 14) * 2 : 0;

  ctx.save();
  ctx.translate(f.x, 0);
  // Soft shadow, drawn unrotated so a KO'd fighter still casts a flat one.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, FIELD.groundY + 8, d.width * 0.75, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // KO: the whole body lies flat.
  if (f.state === 'ko') {
    ctx.translate(0, f.y - 14);
    ctx.rotate(dir * f.koFall * (Math.PI / 2) * 0.96);
    ctx.translate(0, -(f.y - 14));
  }

  const lean = f.state === 'hurt' ? -dir * 0.14 : f.state === 'attack' && f.attack && f.attack.kind === 'kick' ? dir * 0.1 : 0;
  ctx.translate(0, f.y);
  ctx.rotate(lean);

  const limb = (x1, y1, x2, y2, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  // Legs.
  const stepSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legSpread = f.state === 'attack' && f.attack && f.attack.kind === 'kick' ? 0 : 12;
  if (f.state === 'attack' && f.attack && f.attack.kind === 'kick') {
    // Standing leg plants; the kicking leg extends toward the foe.
    limb(-8 * dir, -d.height * 0.52, -14 * dir, 0, d.dark, 11);
    const ext = Math.min(1, f.attack.frame / 3);
    limb(6 * dir, -d.height * 0.52, dir * (20 + 78 * ext), -d.height * 0.45, d.color, 12);
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.arc(dir * (20 + 78 * ext), -d.height * 0.45, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(-8 * dir, -d.height * 0.52, -14 * dir + stepSwing, 0, d.dark, 11);
    limb(8 * dir, -d.height * 0.52, 14 * dir - stepSwing, 0, d.dark, 11);
  }

  // Torso: a tapered wrap, darker at the belt.
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-d.width * 0.42, -d.height * 0.52);
  ctx.quadraticCurveTo(-d.width * 0.55, -d.height * 0.78, -d.width * 0.36, -d.height * 0.84);
  ctx.lineTo(d.width * 0.36, -d.height * 0.84);
  ctx.quadraticCurveTo(d.width * 0.55, -d.height * 0.78, d.width * 0.42, -d.height * 0.52);
  ctx.closePath();
  ctx.fill();
  // Belt.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-d.width * 0.46, -d.height * 0.58, d.width * 0.92, 9);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-5, -d.height * 0.58, 10, 9);

  // Zephyr's scarf trails behind; Ember's shoulder pads bulk him out.
  if (d.id === 'zephyr') {
    const flutter = Math.sin(f.stateFrame / 6) * 5;
    ctx.strokeStyle = d.light;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * d.width * 0.3, -d.height * 0.82);
    ctx.quadraticCurveTo(-dir * (d.width * 0.7), -d.height * 0.78 + flutter, -dir * (d.width * 0.95), -d.height * 0.66 + flutter);
    ctx.stroke();
  } else {
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(-d.width * 0.34, -d.height * 0.8, 12, 0, Math.PI * 2);
    ctx.arc(d.width * 0.34, -d.height * 0.8, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms, posed by state.
  const armY = -d.height * 0.78;
  if (f.state === 'block') {
    limb(-6 * dir, armY, dir * 22, armY + 16, d.color, 10);
    limb(6 * dir, armY, dir * 20, armY - 14, d.color, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(dir * 24, armY, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.attack && f.attack.kind === 'punch') {
    const ext = Math.min(1, f.attack.frame / 3);
    limb(-6 * dir, armY, -14 * dir, armY + 12, d.color, 10);
    limb(6 * dir, armY, dir * (18 + 52 * ext), armY - 4, d.color, 10);
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.arc(dir * (18 + 52 * ext), armY - 4, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.attack && f.attack.kind === 'special' && d.specialKind === 'dash') {
    // Both arms sweep back as the gale gathers.
    limb(-6 * dir, armY, -dir * 26, armY + 8, d.color, 10);
    limb(6 * dir, armY, -dir * 22, armY - 12, d.color, 10);
  } else if (f.state === 'attack' && f.attack && f.attack.kind === 'special' && d.specialKind === 'slam') {
    // Both fists rise overhead, ready to come down.
    limb(-6 * dir, armY, -dir * 14, armY - 44, d.color, 10);
    limb(6 * dir, armY, dir * 14, armY - 44, d.color, 10);
  } else if (f.state === 'win') {
    limb(-6 * dir, armY, -dir * 18, armY + 10, d.color, 10);
    limb(6 * dir, armY, dir * 12, armY - 46, d.color, 10);
    ctx.fillStyle = d.light;
    ctx.beginPath();
    ctx.arc(dir * 12, armY - 46, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const guard = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : Math.sin(f.stateFrame / 12) * 3;
    limb(-6 * dir, armY, -dir * 12, armY + 14, d.color, 10);
    limb(6 * dir, armY, dir * 20, armY + 6 + guard, d.color, 10);
  }

  // Head.
  const hy = -d.height * 0.9 + bob;
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, hy, 17, 0, Math.PI * 2);
  ctx.fill();
  // Zephyr's headband with a fluttering tail; Ember's topknot.
  if (d.id === 'zephyr') {
    ctx.fillStyle = d.color;
    ctx.fillRect(-17, hy - 9, 34, 6);
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dir * 14, hy - 6);
    ctx.quadraticCurveTo(-dir * 30, hy - 2 + Math.sin(f.stateFrame / 5) * 3, -dir * 38, hy + 6);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath();
    ctx.arc(0, hy - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-3, hy - 25, 6, 8);
  }
  // One visible eye so the face reads at a glance.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(dir * 6, hy - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- particles

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = p.alpha;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'streak') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    } else if (p.kind === 'debris') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- HUD

function drawHud(ctx, match) {
  const top = 26;
  const bw = 480;
  const bh = 22;
  // Player 1 bar (left, drains right-to-left visually from the centre).
  bar(ctx, 40, top, bw, bh, match.p1.health / 100, '#39e6d8', '#0d3f3c');
  bar(ctx, FIELD.width - 40 - bw, top, bw, bh, match.p2.health / 100, '#ff7a2f', '#4d2208');
  // Names and round pips.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `bold 20px ${DISPLAY}`;
  ctx.fillText('ZEPHYR', 44, top + 48);
  ctx.fillStyle = '#39e6d8';
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(44 + i * 26, top + 64, 8, 0, Math.PI * 2);
    if (i < match.p1.roundsWon) ctx.fill();
    else {
      ctx.strokeStyle = '#39e6d8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('EMBER', FIELD.width - 44, top + 48);
  ctx.fillStyle = '#ff7a2f';
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(FIELD.width - 44 - i * 26, top + 64, 8, 0, Math.PI * 2);
    if (i < match.p2.roundsWon) ctx.fill();
    else {
      ctx.strokeStyle = '#ff7a2f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // Timer in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0d1026';
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, top + 16, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = match.secondsLeft <= 10 ? '#ff5a4e' : '#ffffff';
  ctx.font = `bold 28px ${DISPLAY}`;
  ctx.fillText(String(match.secondsLeft), FIELD.width / 2, top + 26);
  // Meters under the health bars.
  bar(ctx, 40, top + 84, bw, 10, match.p1.meter / 100, '#ffd23f', '#3a2f08');
  bar(ctx, FIELD.width - 40 - bw, top + 84, bw, 10, match.p2.meter / 100, '#ffd23f', '#3a2f08');
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = match.p1.meter >= 100 ? '#ffd23f' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'left';
  ctx.fillText(match.p1.meter >= 100 ? 'GALE RUSH READY — press H' : 'METER', 44, top + 108);
  ctx.fillStyle = match.p2.meter >= 100 ? '#ffd23f' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText(match.p2.meter >= 100 ? 'QUAKE SLAM READY — press /' : 'METER', FIELD.width - 44, top + 108);
  // Round label.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`ROUND ${match.round}`, FIELD.width / 2, top + 92);
}

function drawBanner(ctx, text, sub, frame) {
  const pop = Math.min(1, frame / 8);
  ctx.save();
  ctx.translate(FIELD.width / 2, 300);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255,122,47,0.9)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 96px ${DISPLAY}`;
  ctx.fillText(text, 0, 0);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(sub, 0, 46);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- screens

function drawTitle(ctx, frame, mouse) {
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff7a2f';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 92px ${DISPLAY}`;
  ctx.fillText('EMBER CLASH', FIELD.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe8ff';
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Two fighters. One dojo. Best of three rounds.', FIELD.width / 2, 288);

  // Mode cards.
  const cards = [
    { key: '1', title: '1P vs CPU', sub: 'Zephyr vs Ember, computer-run', x: FIELD.width / 2 - 340, mode: 'cpu' },
    { key: '2', title: '2P LOCAL', sub: 'Share the keyboard, settle it', x: FIELD.width / 2 + 20, mode: 'versus' },
  ];
  for (const card of cards) {
    const y = 340;
    const hover = mouse && mouse.x >= card.x && mouse.x <= card.x + 320 && mouse.y >= y && mouse.y <= y + 110;
    ctx.fillStyle = hover ? 'rgba(255,255,255,0.14)' : 'rgba(10,8,24,0.6)';
    roundRectPath(ctx, card.x, y, 320, 110, 14);
    ctx.fill();
    ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, card.x, y, 320, 110, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`press ${card.key}`, card.x + 160, y + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 26px ${DISPLAY}`;
    ctx.fillText(card.title, card.x + 160, y + 70);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = `15px ${FONT}`;
    ctx.fillText(card.sub, card.x + 160, y + 96);
  }

  // Control lines on a dark translucent panel, so they stay readable over
  // the middle lantern's glow behind them.
  ctx.fillStyle = 'rgba(8,6,16,0.62)';
  roundRectPath(ctx, FIELD.width / 2 - 350, 488, 700, 104, 12);
  ctx.fill();
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', FIELD.width / 2, 510);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', FIELD.width / 2, 536);
  ctx.fillText('M mute · click a card or press 1 / 2 to begin', FIELD.width / 2, 572);

  // A quiet hint at the bottom.
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('A complete two-player fighting game — no network, no downloads.', FIELD.width / 2, 640);
}

function drawWinner(ctx, match, frame) {
  const w = match.winner;
  ctx.fillStyle = 'rgba(8,6,18,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = w ? w.def.color : '#ffffff';
  ctx.font = `bold 84px ${DISPLAY}`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText(w ? `${w.def.name.toUpperCase()} WINS` : 'DRAW', FIELD.width / 2, 290);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = `22px ${FONT}`;
  const score = `${match.p1.roundsWon} — ${match.p2.roundsWon}`;
  ctx.fillText(w ? `${w.def.title} takes the dojo, ${score} rounds.` : `Nobody takes the dojo this time, ${score}.`, FIELD.width / 2, 340);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = `17px ${FONT}`;
  ctx.fillText('R — rematch    ·    T — back to title', FIELD.width / 2, 392);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `14px ${FONT}`;
  ctx.fillText('Click anywhere to rematch, or press T for the title screen.', FIELD.width / 2, 424);
}

// ---------------------------------------------------------------- entry point

export function drawGame(ctx, screen, match, frame, mouse) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  if (match && match.phase !== 'title') {
    // Deterministic shake from the frame counter, never Math.random.
    const s = match.screenShake;
    if (s > 0.2) {
      const a = match.frame * 0.7;
      ctx.translate(Math.sin(a * 1.3) * s * 0.5, Math.cos(a * 1.1) * s * 0.5);
    }
  }
  drawSky(ctx, frame);
  drawDojo(ctx, frame);
  if (screen === 'title') {
    drawTitle(ctx, frame, mouse);
  } else if (match) {
    drawFighter(ctx, match.p2);
    drawFighter(ctx, match.p1);
    drawParticles(ctx, match.particles);
    drawHud(ctx, match);
    if (match.phase === 'intro') {
      drawBanner(ctx, `ROUND ${match.round}`, match.phaseFrame < 60 ? 'Get ready…' : 'FIGHT!', match.phaseFrame);
    } else if (match.phase === 'roundEnd') {
      drawBanner(ctx, match.banner, match.roundWinner ? `${match.roundWinner.def.name} takes the round` : 'Nobody takes it', match.phaseFrame);
    } else if (match.phase === 'matchEnd') {
      drawWinner(ctx, match, match.phaseFrame);
    }
  }
  ctx.restore();
}
