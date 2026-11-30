// Ember Clash — entry point. Owns the canvas, the screen state machine (title,
// match, winner), the fixed-step loop and the ?shot= screenshot scenes.
// The game never talks to the network; every file it loads lives under game/.
import { FIELD, STEP } from './config.js';
import { Keyboard, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { World, PHASE } from './world.js';
import { draw, SCREEN, HealthTrail } from './render.js';
import { stageShot, worldForShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? 11);
const seed = Number.isFinite(seedParam) ? seedParam : 11;

/** Scale the 1280x720 field to the window, keeping its aspect. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

const keyboard = new Keyboard();
keyboard.attach();
const sounds = new SoundBank();
const trails = { p1: new HealthTrail(), p2: new HealthTrail() };

let screen = SCREEN.TITLE;
let world = null;
let lastStatus = '';

function setStatus(text) {
  if (text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function startMatch(mode) {
  world = new World(mode, seed);
  trails.p1 = new HealthTrail();
  trails.p2 = new HealthTrail();
  screen = SCREEN.PLAY;
  setStatus(mode === 'cpu' ? 'Zephyr versus the computer Ember. Best of three rounds.' : 'Zephyr versus Ember, two players. Best of three rounds.');
}

function backToTitle() {
  world = null;
  screen = SCREEN.TITLE;
  setStatus('Ember Clash. Press 1 for one player against the computer, 2 for two players.');
}

/** Play this step's sound cues. */
function playCues(w) {
  for (const cue of w.takeEvents()) {
    if (cue === 'punch') sounds.punch();
    else if (cue === 'kick') sounds.kick();
    else if (cue === 'block') sounds.block();
    else if (cue === 'jump') sounds.jump();
    else if (cue === 'special' || cue === 'specialHit') sounds.special();
    else if (cue === 'bell') sounds.bell();
    else if (cue === 'ko') sounds.ko();
  }
}

/** A screenshot scene: stage it, draw one frame, and stop. */
function runShotScene() {
  fitCanvas();
  const shotWorld = worldForShot(seed);
  const staged = stageShot(shotName, shotWorld);
  // The health trails show the damage already dealt.
  trails.p1.shown = shotWorld.p1.health;
  trails.p2.shown = shotWorld.p2.health;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  draw(ctx, staged.screen, shotWorld, trails);
  window.__shotDone = true;
  window.__game = { screen: staged.screen, world: shotWorld };
}

/** The interactive game: mouse, menu keys, the fixed-step loop, rendering. */
function runInteractive() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  setStatus('Ember Clash. Press 1 for one player against the computer, 2 for two players.');

  // Mouse: the title cards and the winner screen's rematch.
  canvas.addEventListener('click', (event) => {
    sounds.unlock();
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    if (screen === SCREEN.TITLE) {
      if (y >= 350 && y <= 460) {
        if (x >= FIELD.width / 2 - 340 && x < FIELD.width / 2 - 20) {
          sounds.click();
          startMatch('cpu');
        } else if (x >= FIELD.width / 2 + 20 && x < FIELD.width / 2 + 340) {
          sounds.click();
          startMatch('versus');
        }
      }
    } else if (screen === SCREEN.OVER) {
      sounds.click();
      startMatch(world.mode);
    }
  });
  window.addEventListener('keydown', () => sounds.unlock(), { once: true });
  window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;

    // Menu keys (edges, once per press).
    if (keyboard.pressed.has('Digit1') && screen === SCREEN.TITLE) {
      sounds.click();
      startMatch('cpu');
    } else if (keyboard.pressed.has('Digit2') && screen === SCREEN.TITLE) {
      sounds.click();
      startMatch('versus');
    } else if (keyboard.pressed.has('KeyM')) {
      sounds.setMuted(!sounds.muted);
    }
    if (screen === SCREEN.OVER && world) {
      if (keyboard.pressed.has('KeyR')) {
        sounds.click();
        startMatch(world.mode);
      } else if (keyboard.pressed.has('KeyT')) {
        sounds.click();
        backToTitle();
      }
    }

    // Fixed-step simulation. Pressed edges apply to the first step only, and
    // are always cleared once per frame so a key never sticks.
    let steps = 0;
    let firstStep = true;
    while (accumulator >= STEP && steps < 5) {
      accumulator -= STEP;
      steps += 1;
      if (screen === SCREEN.PLAY && world) {
        const intents = { p1: keyboard.intent(P1_KEYS), p2: keyboard.intent(P2_KEYS) };
        world.step(intents);
        playCues(world);
        if (world.phase === PHASE.MATCH_END) screen = SCREEN.OVER;
      }
      if (firstStep) {
        keyboard.endStep();
        firstStep = false;
      }
    }
    if (steps === 5) accumulator = 0;
    keyboard.endStep();

    // Render.
    trails.p1.update(world ? world.p1.health : 100);
    trails.p2.update(world ? world.p2.health : 100);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    draw(ctx, screen, world, trails);
  }
  requestAnimationFrame(frame);

  window.__game = {
    get screen() {
      return screen;
    },
    get world() {
      return world;
    },
    startMatch,
    backToTitle,
  };
}

if (shotName) {
  runShotScene();
} else {
  runInteractive();
}
