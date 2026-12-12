// state.js — one run of Lanterndeep: the player, the clock, the move
// counter, score, and every rule that makes a wrong turn cost something.

import { generateMaze, cellKey, isFloor, WALL } from './maze-gen.js';
import { levelSpecFor, parTimeSeconds } from './levels.js';

export const SCORE = {
  gem: 150,
  key: 250,
  door: 200,
  portal: 40,
  trapPenalty: -300,
  trapTimeSeconds: 5,
  levelBase: 1000,
  perSecondUnderPar: 25,
  perMoveUnderPar: 4,
};

export function newRun(seedBase) {
  return {
    seedBase,
    level: 1,
    totalScore: 0,
    totalMoves: 0,
    phase: 'playing',
    banner: null,
    muted: false,
    state: null,
  };
}

export function startLevel(run, levelNumber) {
  const spec = levelSpecFor(levelNumber);
  const maze = generateMaze(spec, run.seedBase + levelNumber * 7919);
  const state = {
    spec,
    maze,
    level: levelNumber,
    parSeconds: parTimeSeconds(maze, levelNumber),
    elapsed: 0,
    moves: 0,
    score: 0,
    explored: new Set(),
    trail: [],
    hasKey: false,
    keyTaken: false,
    doorOpen: !maze.door,
    bombs: spec.startBombs,
    gemsLeft: new Set(maze.gems.map((g) => cellKey(g.x, g.y))),
    trapsLeft: new Set(maze.traps.map((t) => cellKey(t.x, t.y))),
    bombPickupsLeft: new Set(maze.bombPickups.map((b) => cellKey(b.x, b.y))),
    portalCooldown: 0,
    phase: 'playing',
    wonAt: null,
    stars: 0,
    message: '',
    messageUntil: 0,
    player: {
      cellX: maze.start.x,
      cellY: maze.start.y,
      pixelX: maze.start.x,
      pixelY: maze.start.y,
      facing: 'east',
      stepPhase: 0,
    },
    walkQueue: [],
    events: [],
  };
  markExplored(state, maze.start.x, maze.start.y);
  run.state = state;
  run.level = levelNumber;
  return state;
}

export function markExplored(state, x, y) {
  // The lantern reveals a small diamond around the player; the minimap
  // fills in exactly these cells, so the map is earned by walking.
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 3) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < state.maze.width && ny < state.maze.height) {
        state.explored.add(cellKey(nx, ny));
      }
    }
  }
}

export function exploredFraction(state) {
  let floor = 0;
  let seen = 0;
  for (let y = 0; y < state.maze.height; y++) {
    for (let x = 0; x < state.maze.width; x++) {
      if (state.maze.cells[y * state.maze.width + x] !== WALL) {
        floor++;
        if (state.explored.has(cellKey(x, y))) seen++;
      }
    }
  }
  return floor === 0 ? 0 : seen / floor;
}

function say(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.elapsed + (seconds || 2.4);
}

export function canEnter(state, x, y) {
  if (!isFloor(state.maze, x, y)) return false;
  if (state.maze.door && !state.doorOpen && x === state.maze.door.x && y === state.maze.door.y) {
    return state.hasKey;
  }
  return true;
}

export function tryStep(run, dx, dy) {
  const state = run.state;
  if (state.phase !== 'playing') return false;
  const nx = state.player.cellX + dx;
  const ny = state.player.cellY + dy;
  state.player.facing = dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north';
  if (!canEnter(state, nx, ny)) {
    if (state.maze.door && nx === state.maze.door.x && ny === state.maze.door.y && !state.doorOpen) {
      say(state, 'Locked. The brass key is somewhere in the maze.');
      state.events.push({ type: 'locked', x: nx, y: ny });
    } else {
      state.events.push({ type: 'bump', x: nx, y: ny });
    }
    return false;
  }
  state.player.cellX = nx;
  state.player.cellY = ny;
  state.player.stepPhase += 1;
  state.moves += 1;
  run.totalMoves += 1;
  state.trail.push({ x: nx, y: ny });
  if (state.trail.length > 400) state.trail.shift();
  markExplored(state, nx, ny);
  resolveCell(run, nx, ny);
  return true;
}

function resolveCell(run, x, y) {
  const state = run.state;
  const maze = state.maze;
  const key = cellKey(x, y);

  if (maze.key && !state.keyTaken && x === maze.key.x && y === maze.key.y) {
    state.keyTaken = true;
    state.hasKey = true;
    state.score += SCORE.key;
    say(state, 'Brass key found! +' + SCORE.key);
    state.events.push({ type: 'key', x, y });
  }
  if (maze.door && !state.doorOpen && x === maze.door.x && y === maze.door.y && state.hasKey) {
    state.doorOpen = true;
    state.hasKey = false;
    state.score += SCORE.door;
    say(state, 'The locked door swings open. +' + SCORE.door);
    state.events.push({ type: 'door', x, y });
  }
  if (state.gemsLeft.has(key)) {
    state.gemsLeft.delete(key);
    state.score += SCORE.gem;
    say(state, 'Lantern gem +' + SCORE.gem);
    state.events.push({ type: 'gem', x, y });
  }
  if (state.bombPickupsLeft.has(key)) {
    state.bombPickupsLeft.delete(key);
    state.bombs += 1;
    say(state, 'Wall-bomb picked up — press SPACE facing a wall.');
    state.events.push({ type: 'bomb-pickup', x, y });
  }
  if (state.trapsLeft.has(key)) {
    state.trapsLeft.delete(key);
    state.score = Math.max(0, state.score + SCORE.trapPenalty);
    state.elapsed += SCORE.trapTimeSeconds;
    say(state, 'Spike trap! ' + SCORE.trapPenalty + ' score, +' + SCORE.trapTimeSeconds + 's on the clock.');
    state.events.push({ type: 'trap', x, y });
  }
  if (maze.portals.length === 2 && state.portalCooldown <= 0) {
    const [a, b] = maze.portals;
    const other = (x === a.x && y === a.y) ? b : (x === b.x && y === b.y) ? a : null;
    if (other) {
      state.player.cellX = other.x;
      state.player.cellY = other.y;
      state.player.pixelX = other.x;
      state.player.pixelY = other.y;
      state.portalCooldown = 1.2;
      state.score += SCORE.portal;
      say(state, 'Moon portal — the route folds in on itself.');
      markExplored(state, other.x, other.y);
      state.events.push({ type: 'portal', x: other.x, y: other.y });
    }
  }
  if (x === maze.exit.x && y === maze.exit.y) {
    finishLevel(run);
  }
}

export function useBomb(run) {
  const state = run.state;
  if (state.phase !== 'playing' || state.bombs <= 0) return false;
  const dirs = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] };
  const [dx, dy] = dirs[state.player.facing];
  const wx = state.player.cellX + dx;
  const wy = state.player.cellY + dy;
  const beyondX = wx + dx;
  const beyondY = wy + dy;
  if (wx <= 0 || wy <= 0 || wx >= state.maze.width - 1 || wy >= state.maze.height - 1) return false;
  if (state.maze.cells[wy * state.maze.width + wx] !== WALL) return false;
  if (!isFloor(state.maze, beyondX, beyondY)) return false;
  state.maze.cells[wy * state.maze.width + wx] = 0;
  state.bombs -= 1;
  state.moves += 1;
  say(state, 'Boom — a shortcut through the wall.');
  markExplored(state, wx, wy);
  state.events.push({ type: 'bomb', x: wx, y: wy });
  return true;
}

export function finishLevel(run) {
  const state = run.state;
  state.phase = 'won';
  state.wonAt = state.elapsed;
  const underPar = Math.max(0, Math.floor(state.parSeconds - state.elapsed));
  const movePar = Math.round(state.maze.solutionLength * 1.35);
  const underMoves = Math.max(0, movePar - state.moves);
  const bonus = SCORE.levelBase + underPar * SCORE.perSecondUnderPar + underMoves * SCORE.perMoveUnderPar;
  state.score += bonus;
  state.levelBonus = bonus;
  state.stars = state.elapsed <= state.parSeconds ? 3 : state.elapsed <= state.parSeconds * 1.6 ? 2 : 1;
  run.totalScore += state.score;
  say(state, 'Gate reached!', 5);
  state.events.push({ type: 'win', x: state.maze.exit.x, y: state.maze.exit.y });
}

export function tickClock(run, dt) {
  const state = run.state;
  if (state.phase === 'playing') state.elapsed += dt;
  if (state.portalCooldown > 0) state.portalCooldown -= dt;
}

export function formatClock(seconds) {
  const whole = Math.floor(seconds);
  const tenths = Math.floor((seconds - whole) * 10);
  const mm = String(Math.floor(whole / 60)).padStart(2, '0');
  const ss = String(whole % 60).padStart(2, '0');
  return mm + ':' + ss + '.' + tenths;
}
