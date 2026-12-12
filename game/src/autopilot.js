// autopilot.js — stages honest mid-game moments for screenshots and
// playtests: it walks the real solution route through the real rules
// (key, door, traps, portals all resolve), stopping part-way so the
// minimap is partly filled and the clock and move counter read true.
// The route is recomputed after every step, so a moon-portal warp or a
// door unlocking mid-walk simply folds into the next step.

import { solutionRoute } from './pathfind.js';
import { tryStep, tickClock } from './state.js';

export function walkRouteFraction(run, fraction, secondsPerStep) {
  const state = run.state;
  const estimate = Math.max(1, solutionRoute(state).length - 1);
  const budget = Math.max(0, Math.min(estimate, Math.floor(estimate * fraction)));
  let walked = 0;
  while (walked < budget && state.phase === 'playing') {
    const route = solutionRoute(state);
    if (route.length < 2) break;
    const dx = route[1].x - state.player.cellX;
    const dy = route[1].y - state.player.cellY;
    if (Math.abs(dx) + Math.abs(dy) !== 1) break;
    if (!tryStep(run, dx, dy)) break;
    tickClock(run, secondsPerStep || 0.34);
    walked++;
  }
  state.player.pixelX = state.player.cellX;
  state.player.pixelY = state.player.cellY;
  state.events.length = 0;
  return walked;
}

export function walkToExit(run, secondsPerStep) {
  const state = run.state;
  let walked = 0;
  const cap = state.maze.width * state.maze.height * 2;
  while (state.phase === 'playing' && walked < cap) {
    const route = solutionRoute(state);
    if (route.length < 2) break;
    const dx = route[1].x - state.player.cellX;
    const dy = route[1].y - state.player.cellY;
    if (Math.abs(dx) + Math.abs(dy) !== 1) break;
    if (!tryStep(run, dx, dy)) break;
    tickClock(run, secondsPerStep || 0.34);
    walked++;
  }
  state.player.pixelX = state.player.cellX;
  state.player.pixelY = state.player.cellY;
  state.events.length = 0;
  return walked;
}
