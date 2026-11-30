// Ember Clash — shared constants: stage, fighters, moves, controls, match rules.
// Every number that shapes the fight lives here so the rest of the game reads
// like a rulebook instead of a pile of magic constants.

export const FIELD = {
  width: 1280,
  height: 720,
  groundY: 620,
  wallLeft: 60,
  wallRight: 1220,
};

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  introFrames: 100,
  roundEndFrames: 130,
  maxHealth: 100,
  maxMeter: 100,
  meterOnHitDealt: 20,
  meterOnHitTaken: 10,
  chipPunch: 1,
  chipKick: 2,
  chipSpecial: 2,
};

export const CONTROLS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    punch: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    punch: 'Comma',
    kick: 'Period',
    special: 'Slash',
  },
  mute: 'KeyM',
  rematch: 'KeyR',
  title: 'KeyT',
  modeCpu: 'Digit1',
  modeVersus: 'Digit2',
};

// One move entry: how long it takes to come out, how long it can hit, how long
// you are stuck afterwards, how far it reaches, how hard it hits, and how much
// the game freezes (hitstop) and shakes when it lands.
export const MOVES = {
  punch: { startup: 5, active: 4, recover: 9, range: 78, damage: 6, hitstop: 4, shake: 3, push: 3, meter: 20 },
  kick: { startup: 9, active: 5, recover: 15, range: 112, damage: 12, hitstop: 6, shake: 6, push: 7, meter: 20 },
  special: { startup: 13, active: 9, recover: 21, range: 150, damage: 20, hitstop: 9, shake: 11, push: 12, meter: 0 },
};

export const HITSTUN = { punch: 11, kick: 15, special: 22 };
export const BLOCKSTUN = 7;

export const FIGHTERS = {
  zephyr: {
    id: 'zephyr',
    name: 'Zephyr',
    title: 'the Gale Acrobat',
    color: '#39e6d8',
    dark: '#0d7d74',
    light: '#a5fff6',
    height: 152,
    width: 46,
    speed: 4.7,
    jumpVel: -15.5,
    weight: 1.0,
    kickDamage: 11,
    specialName: 'GALE RUSH',
    specialKind: 'dash',
  },
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'the Cinder Brawler',
    color: '#ff7a2f',
    dark: '#9e440e',
    light: '#ffc08a',
    height: 146,
    width: 60,
    speed: 3.6,
    jumpVel: -13.8,
    weight: 1.25,
    kickDamage: 13,
    specialName: 'QUAKE SLAM',
    specialKind: 'slam',
  },
};

export const STAGE = {
  // Lanterns hang from the roof beam; their glow is warm but dim enough that
  // the title screen's control panel (drawn in render.js) stays readable.
  lanterns: [
    { x: 300, y: 150, r: 34 },
    { x: 640, y: 128, r: 40 },
    { x: 980, y: 150, r: 34 },
  ],
  moon: { x: 1050, y: 110, r: 58 },
  // Seeded star field, generated once in render.js from these counts.
  stars: 90,
};
