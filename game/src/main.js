// Ember Clash — the entry point: fixed-step loop, screen flow, input wiring
// and the window.__game hook the play-tester and the screenshot poses use.
//
// Screens: 'title' -> 'fight' (intro/fight/roundEnd/matchEnd inside the
// Match) -> 'over' is the Match's matchEnd phase, shown by the same screen.
// `?shot=<name>` renders one frozen pose instead of playing.

import { FIELD, CONTROLS } from './config.js';
import { Keyboard, Mouse } from './input.js';
import { SoundBank } from './audio.js';
import { Match } from './world.js';
import { drawGame } from './render.js';
import { buildShot } from './shots.js';

const STEP = 1000 / 60;
const MAX_STEPS = 5;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const keyboard = new Keyboard();
const mouse = new Mouse(canvas);
const sounds = new SoundBank();

window.addEventListener('keydown', Keyboard.preventScroll);
// The first gesture unlocks audio and starts the title drone (the context
// cannot exist before a gesture, so a load-time startDrone would be a no-op).
const unlockAudio = () => {
  sounds.unlock();
  if (screen === 'title') sounds.startDrone();
};
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('pointerdown', unlockAudio, { once: true });

let screen = 'title';
let match = null;
let frame = 0;
let seedCounter = 0xE8BE;

// The title screen's two mode cards, in canvas pixels (same numbers as
// render.js draws them at).
const MODE_CARDS = [
  { x: FIELD.width / 2 - 340, y: 340, w: 320, h: 110, mode: 'cpu' },
  { x: FIELD.width / 2 + 20, y: 340, w: 320, h: 110, mode: 'versus' },
];

function startMatch(mode) {
  seedCounter += 1;
  match = new Match(mode, 0xBEEF + seedCounter);
  match.startMatch();
  screen = 'fight';
  sounds.stopDrone();
  sounds.click();
}

function backToTitle() {
  match = null;
  screen = 'title';
  sounds.startDrone();
}

function readInputs() {
  const c1 = CONTROLS.p1;
  const c2 = CONTROLS.p2;
  return {
    p1: {
      left: keyboard.held(c1.left),
      right: keyboard.held(c1.right),
      jump: keyboard.hit(c1.jump),
      block: keyboard.held(c1.block),
      punch: keyboard.hit(c1.punch),
      kick: keyboard.hit(c1.kick),
      special: keyboard.hit(c1.special),
    },
    p2: {
      left: keyboard.held(c2.left),
      right: keyboard.held(c2.right),
      jump: keyboard.hit(c2.jump),
      block: keyboard.held(c2.block),
      punch: keyboard.hit(c2.punch),
      kick: keyboard.hit(c2.kick),
      special: keyboard.hit(c2.special),
    },
  };
}

function step() {
  frame++;
  if (keyboard.hit(CONTROLS.mute)) sounds.toggleMute();

  if (screen === 'title') {
    if (keyboard.hit(CONTROLS.modeCpu)) startMatch('cpu');
    else if (keyboard.hit(CONTROLS.modeVersus)) startMatch('versus');
    else {
      for (const card of MODE_CARDS) {
        if (mouse.takeClick(card.x, card.y, card.w, card.h)) {
          startMatch(card.mode);
          break;
        }
      }
    }
  } else if (match && match.phase === 'matchEnd') {
    // On the winner screen, R (or a click) rematches and T goes to title.
    if (keyboard.hit(CONTROLS.rematch) || mouse.clicked) {
      mouse.clicked = false;
      startMatch(match.mode);
    } else if (keyboard.hit(CONTROLS.title)) {
      backToTitle();
    }
  } else if (match) {
    match.step(readInputs(), sounds);
  }
  // Edges live for exactly one fixed step, whatever the screen.
  keyboard.endStep();
  mouse.endStep();
}

let last = performance.now();
let acc = 0;

function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  let n = 0;
  while (acc >= STEP && n < MAX_STEPS) {
    step();
    acc -= STEP;
    n++;
  }
  if (n === MAX_STEPS) acc = 0;
  drawGame(ctx, screen, match, frame, mouse);
  requestAnimationFrame(loop);
}

// Screenshot mode: build one frozen pose, render it once, and signal done.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const shot = buildShot(shotName);
  screen = shot.screen;
  match = shot.match;
  drawGame(ctx, screen, match, 30, mouse);
  window.__shotDone = true;
  window.__game = {
    get screen() {
      return screen;
    },
    get world() {
      return match;
    },
    startMatch,
    backToTitle,
  };
} else {
  // The title drone starts on the first key or pointer gesture (see above).
  window.__game = {
    get screen() {
      return screen;
    },
    get world() {
      return match;
    },
    startMatch,
    backToTitle,
  };
  requestAnimationFrame(loop);
}
