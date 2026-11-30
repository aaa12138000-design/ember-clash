// Ember Clash — deterministic screenshot poses for `?shot=<name>`.
// Each pose builds a frozen world state from a fixed seed so the same URL
// always renders the same frame. The parent (or a headless browser) waits
// for `window.__shotDone` and captures the canvas at 1280x720.
//
//   ?shot=title  — the title screen with both mode cards.
//   ?shot=fight  — mid-fight: Zephyr's kick landing on Ember, sparks flying.
//   ?shot=win    — the winner screen: Zephyr takes the dojo 2–0.

import { Match } from './world.js';

export function buildShot(name) {
  if (name === 'title') {
    return { screen: 'title', match: null };
  }

  if (name === 'fight') {
    const match = new Match('cpu', 11);
    match.startMatch();
    // Step through the intro so the world is in its fight phase, then pose
    // the fighters by hand: a real game state, frozen mid-hit.
    const idle = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    for (let i = 0; i < 200 && match.phase !== 'fight'; i++) {
      match.step({ p1: { ...idle }, p2: { ...idle } }, null);
    }
    match.p1.x = match.p2.x - 110;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.p1.startAttack('kick');
    match.p1.attack.frame = 10; // inside the kick's active frames
    match.p2.health = 82;
    match.p2.meter = 40;
    match.p1.meter = 65;
    match.timerFrames = 47 * 60;
    match.spawnSparks(match.p2.x - 20, match.p2.y - 95, '#39e6d8', 16);
    match.spawnSparks(match.p2.x - 10, match.p2.y - 70, '#ffffff', 6);
    return { screen: 'fight', match };
  }

  if (name === 'win') {
    const match = new Match('cpu', 23);
    match.startMatch();
    match.p1.roundsWon = 2;
    match.p2.roundsWon = 0;
    match.p2.health = 0;
    match.p2.state = 'ko';
    match.p2.koFall = 1;
    match.p1.win();
    match.winner = match.p1;
    match.roundWinner = match.p1;
    match.phase = 'matchEnd';
    match.phaseFrame = 40;
    match.banner = 'K.O.';
    return { screen: 'over', match };
  }

  return { screen: 'title', match: null };
}
