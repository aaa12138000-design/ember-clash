// The screenshot scenes behind ?shot=cover|special|ko. Each one plays the
// real rules forward from a fresh match for a fixed number of steps, steered
// by scripted autopilots, so the frame is what a short game really looks like
// and the same seed always gives the same frame. No keyboard, no randomness
// outside the seed.
import { FIELD, FIGHTER, STEP } from './config.js';
import { World, Brain, PHASE } from './world.js';
import { SCREEN } from './render.js';
import { emptyIntent } from './input.js';

/** An aggressive autopilot: close in, punch and kick in range, fire the special when charged. */
function aggressive(self, foe) {
  const intent = emptyIntent();
  const dist = Math.abs(foe.x - self.x);
  const toward = foe.x > self.x ? 'right' : 'left';
  if (self.meter >= FIGHTER.maxMeter && dist < 150) {
    intent.specialPressed = true;
    return intent;
  }
  if (dist > 120) {
    intent[toward] = true;
  } else if (dist > 95) {
    intent.kickPressed = true;
    intent[toward] = true;
  } else {
    intent.punchPressed = true;
  }
  return intent;
}

/** A passive autopilot: stands, blocks now and then. Used for the KO scene's victim. */
function passive(self, foe, step) {
  const intent = emptyIntent();
  intent.block = step % 90 < 25;
  return intent;
}

/**
 * Step a versus-mode world with the two autopilots until `stop` says enough.
 * Returns the number of steps run.
 */
function runScene(world, brain, p1Auto, p2Auto, stop, maxSteps) {
  let steps = 0;
  while (steps < maxSteps && !stop(world, steps)) {
    const p1 = p1Auto(world.p1, world.p2, steps);
    const p2 = p2Auto === 'brain' ? brain.think(world.p2, world.p1, world.stepCount) : p2Auto(world.p2, world.p1, steps);
    world.step({ p1, p2 });
    steps += 1;
  }
  return steps;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: mid-fight, both fighters trading blows. special: the instant Zephyr's
 * GALE RUSH lands on Ember. ko: the winner screen after Zephyr takes the match.
 */
export function stageShot(name, world) {
  const brain = new Brain(world.seed + 7);
  if (name === 'special') {
    // Zephyr stays charged until his GALE RUSH connects: top the meter up each
    // step so the autopilot keeps firing it whenever in range, and stop on the
    // impact frame, while the hitstop still holds the sparks in the air.
    let connected = false;
    let steps = 0;
    while (steps < 1500 && !connected) {
      // Keep Zephyr charged until his GALE RUSH starts; once it is out, leave
      // the meter spent so the captured frame shows it honestly consumed.
      if (!(world.p1.state === 'attack' && world.p1.move?.name === 'special')) {
        world.p1.meter = FIGHTER.maxMeter;
      }
      const p1 = aggressive(world.p1, world.p2, steps);
      const p2 = brain.think(world.p2, world.p1, world.stepCount);
      world.step({ p1, p2 });
      steps += 1;
      if (world.events.includes('specialHit')) connected = true;
    }
    return { screen: SCREEN.PLAY };
  }
  if (name === 'ko') {
    // Zephyr beats a passive Ember twice: the match ends on the winner screen.
    runScene(
      world, brain, aggressive, passive,
      (w) => w.phase === PHASE.MATCH_END,
      5000,
    );
    return { screen: SCREEN.OVER };
  }
  // cover: a lively mid-fight exchange.
  runScene(
    world, brain, aggressive, 'brain',
    (w, steps) => steps >= 7 / STEP || w.phase === PHASE.MATCH_END,
    600,
  );
  return { screen: SCREEN.PLAY };
}

/** Build a fresh world for a scene, in versus mode so both sides are scripted. */
export function worldForShot(seed) {
  return new World('versus', seed);
}
