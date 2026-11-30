// Ember Clash — every number that defines how the game feels, kept in one place.
// The arena is a fixed 1280x720 logical stage. The renderer scales that stage
// to fit the browser window, so none of these values depends on the screen size.

/** The stage: width, height, and the y of the floor the fighters stand on. */
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** One simulation step, in seconds. The game advances at a fixed 60 steps a
 *  second no matter how fast the display refreshes. */
export const STEP = 1 / 60;

/**
 * How a match flows: a short "ROUND n" intro, a "FIGHT!" call, then the round
 * runs until a knockout or the clock. First fighter to 2 round wins takes it.
 */
export const ROUND = {
  time: 60,
  winsNeeded: 2,
  introSeconds: 1.1,
  fightSeconds: 0.6,
  koSeconds: 1.6,
  betweenSeconds: 1.4,
};

/** The body every fighter shares: size, walk speed, jump, gravity, resources. */
export const FIGHTER = {
  width: 62,
  height: 148,
  walkSpeed: 300,
  jumpVel: -880,
  gravity: 2400,
  maxHealth: 100,
  maxMeter: 100,
};

/**
 * A move. All times are in simulation steps (60 per second).
 * range is how far the hitbox reaches in front of the fighter, in pixels.
 * damage is health lost on a clean hit; chip is what a blocked hit still takes.
 * hitstun / blockstun are the steps the defender is locked in afterwards.
 * knockback is the pixels-per-second shove put onto the defender.
 * meterGain is the meter the attacker earns for landing the move.
 */
export const MOVES = {
  punch: {
    name: 'punch',
    startup: 5, active: 4, recovery: 9,
    range: 78, damage: 6, chip: 1,
    hitstun: 13, blockstun: 9,
    knockback: 140, meterGain: 8, hitstop: 3, shake: 0,
  },
  kick: {
    name: 'kick',
    startup: 11, active: 5, recovery: 17,
    range: 112, damage: 11, chip: 2,
    hitstun: 17, blockstun: 12,
    knockback: 300, meterGain: 12, hitstop: 4, shake: 3,
  },
  special: {
    name: 'special',
    startup: 15, active: 8, recovery: 24,
    range: 140, damage: 20, chip: 4,
    hitstun: 24, blockstun: 16,
    knockback: 520, meterGain: 0, hitstop: 7, shake: 7,
  },
};

/**
 * Per-fighter flavour layered over the shared moves. Zephyr is the fast one:
 * quicker punch, a dashing three-hit wind slash for a special. Ember is the
 * heavy one: a harder kick and an overhead quake slam.
 */
export const FIGHTERS = {
  zephyr: {
    id: 'zephyr',
    name: 'ZEPHYR',
    title: 'the Gale Acrobat',
    color: '#37d3c8',
    dark: '#0f7d76',
    accent: '#d8fff9',
    walkSpeed: 340,
    jumpVel: -940,
    punch: { startup: 4, active: 4, recovery: 8 },
    kick: { startup: 10, active: 5, recovery: 16 },
    specialName: 'GALE RUSH',
    specialBlurb: 'a dashing three-hit wind slash',
  },
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Cinder Brawler',
    color: '#ff7a2f',
    dark: '#a83c00',
    accent: '#ffe9c9',
    walkSpeed: 265,
    jumpVel: -820,
    punch: { startup: 6, active: 4, recovery: 10 },
    kick: { startup: 12, active: 5, recovery: 18, damage: 13 },
    specialName: 'QUAKE SLAM',
    specialBlurb: 'an overhead slam that shakes the ground',
  },
};

/** Every colour the renderer uses, from the night sky to the health bars. */
export const PALETTE = {
  skyTop: '#1a1440',
  skyMid: '#3b2a63',
  skyLow: '#c65a3c',
  moon: '#ffe9b0',
  mountainFar: '#2c2350',
  mountainNear: '#221a3d',
  dojoWall: '#4a2f28',
  dojoBeam: '#33201b',
  floor: '#6b4a2f',
  floorDark: '#54371f',
  floorLine: '#7d5a38',
  lantern: '#ffb347',
  lanternGlow: 'rgba(255, 179, 71, 0.25)',
  text: '#f5efe4',
  muted: '#b9aec4',
  health: '#57e389',
  healthLow: '#ff5d5d',
  healthBack: '#2a2030',
  healthChip: '#f5f5f5',
  meter: '#ffd23f',
  meterBack: '#2a2030',
  timer: '#f5efe4',
  panel: 'rgba(16, 10, 26, 0.82)',
  spark: '#ffe066',
  sparkAlt: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const DISPLAY_FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';
