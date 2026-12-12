// maze-gen.js — carves a maze with a recursive backtracker, braids a few
// loops into it, then places the exit gate, key, locked door, portals,
// traps, gems and bombs on cells chosen by their distance along the maze.

import { makeSeededRandom, shuffledCopy, pickOne } from './rng.js';

export const WALL = 1;
export const FLOOR = 0;
export const DIRECTIONS = [
  { dx: 1, dy: 0, name: 'east' },
  { dx: -1, dy: 0, name: 'west' },
  { dx: 0, dy: 1, name: 'south' },
  { dx: 0, dy: -1, name: 'north' },
];

export function cellKey(x, y) {
  return x + ',' + y;
}

export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height;
}

export function isFloor(maze, x, y) {
  return insideMaze(maze, x, y) && maze.cells[y * maze.width + x] === FLOOR;
}

function carvePassages(random, width, height) {
  const cells = new Uint8Array(width * height).fill(WALL);
  const visited = new Set();
  const stack = [{ x: 1, y: 1 }];
  cells[width + 1] = FLOOR;
  visited.add(cellKey(1, 1));
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRECTIONS) {
      const nx = here.x + dir.dx * 2;
      const ny = here.y + dir.dy * 2;
      if (nx > 0 && ny > 0 && nx < width - 1 && ny < height - 1 && !visited.has(cellKey(nx, ny))) {
        options.push({ dir, nx, ny });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const step = pickOne(random, options);
    cells[(here.y + step.dir.dy) * width + (here.x + step.dir.dx)] = FLOOR;
    cells[step.ny * width + step.nx] = FLOOR;
    visited.add(cellKey(step.nx, step.ny));
    stack.push({ x: step.nx, y: step.ny });
  }
  return cells;
}

function braidLoops(random, maze, loopCount) {
  // Knock out a few interior walls so the maze has alternate routes:
  // a wrong turn can loop back instead of always dead-ending.
  let opened = 0;
  let guard = 0;
  while (opened < loopCount && guard < loopCount * 40) {
    guard++;
    const x = 1 + Math.floor(random() * (maze.width - 2));
    const y = 1 + Math.floor(random() * (maze.height - 2));
    if (maze.cells[y * maze.width + x] !== WALL) continue;
    const horizontal = isFloor(maze, x - 1, y) && isFloor(maze, x + 1, y) && !isFloor(maze, x, y - 1) && !isFloor(maze, x, y + 1);
    const vertical = isFloor(maze, x, y - 1) && isFloor(maze, x, y + 1) && !isFloor(maze, x - 1, y) && !isFloor(maze, x + 1, y);
    if (horizontal || vertical) {
      maze.cells[y * maze.width + x] = FLOOR;
      opened++;
    }
  }
}

export function distanceField(maze, start, blocked) {
  // Breadth-first distances over floor cells; `blocked` cells act as walls.
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [start];
  dist[start.y * maze.width + start.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const d = dist[here.y * maze.width + here.x];
    for (const dir of DIRECTIONS) {
      const nx = here.x + dir.dx;
      const ny = here.y + dir.dy;
      if (!isFloor(maze, nx, ny)) continue;
      if (blocked && blocked.has(cellKey(nx, ny))) continue;
      if (dist[ny * maze.width + nx] !== -1) continue;
      dist[ny * maze.width + nx] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

function floorCellsByDistance(maze, dist) {
  const cells = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (isFloor(maze, x, y) && dist[y * maze.width + x] > 0) {
        cells.push({ x, y, d: dist[y * maze.width + x] });
      }
    }
  }
  return cells.sort((a, b) => b.d - a.d);
}

function deadEnds(maze) {
  const ends = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isFloor(maze, x, y)) continue;
      let neighbours = 0;
      for (const dir of DIRECTIONS) if (isFloor(maze, x + dir.dx, y + dir.dy)) neighbours++;
      if (neighbours === 1) ends.push({ x, y });
    }
  }
  return ends;
}

export function generateMaze(levelSpec, seed) {
  const random = makeSeededRandom(seed);
  const width = levelSpec.width;
  const height = levelSpec.height;
  const cells = carvePassages(random, width, height);
  const maze = { width, height, cells };
  braidLoops(random, maze, levelSpec.loops);

  const start = { x: 1, y: 1 };
  const fromStart = distanceField(maze, start, null);
  const ranked = floorCellsByDistance(maze, fromStart);
  const exit = { x: ranked[0].x, y: ranked[0].y };
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const claim = (cell) => { taken.add(cellKey(cell.x, cell.y)); return { x: cell.x, y: cell.y }; };
  const free = (cell) => !taken.has(cellKey(cell.x, cell.y));

  // The locked door sits on the only short route: a floor cell whose removal
  // forces a long detour, found by testing candidates near the exit side.
  let door = null;
  let key = null;
  if (levelSpec.lockedDoor) {
    const exitDist = distanceField(maze, exit, null);
    const candidates = ranked.filter((c) => c.d > ranked[0].d * 0.45 && c.d < ranked[0].d * 0.8 && free(c));
    let bestScore = -1;
    for (const cand of shuffledCopy(random, candidates).slice(0, 26)) {
      const blocked = new Set([cellKey(cand.x, cand.y)]);
      const without = distanceField(maze, start, blocked);
      const detour = without[exit.y * width + exit.x];
      const score = detour === -1 ? 10000 : detour - ranked[0].d;
      if (score > bestScore) { bestScore = score; door = { x: cand.x, y: cand.y }; }
    }
    if (door) {
      claim(door);
      // Key lives on the start side of the door, far from the start so the
      // player must explore before the gate route opens.
      const blocked = new Set([cellKey(door.x, door.y)]);
      const reach = distanceField(maze, start, blocked);
      const keySpots = floorCellsByDistance(maze, reach)
        .filter((c) => free(c) && reach[c.y * width + c.x] > 6);
      const keyCell = keySpots[Math.floor(keySpots.length * 0.25)] || keySpots[0];
      if (keyCell) key = claim(keyCell);
      void exitDist;
    }
  }

  // Portal pair: two dead ends, one deep and one shallow. Dead ends make
  // portals an optional shortcut the player chooses, never a forced warp
  // sitting in a one-cell corridor on the only route.
  const portals = [];
  if (levelSpec.portals) {
    const endsWithDist = deadEnds(maze)
      .filter(free)
      .map((c) => ({ ...c, d: fromStart[c.y * width + c.x] }))
      .filter((c) => c.d > 5)
      .sort((a, b) => b.d - a.d);
    const far = endsWithDist.filter((c) => c.d > ranked[0].d * 0.5);
    const near = endsWithDist.filter((c) => c.d < ranked[0].d * 0.45);
    if (far.length && near.length) {
      portals.push(claim(pickOne(random, far.slice(0, 6))));
      portals.push(claim(pickOne(random, near.slice(-6))));
    }
  }

  // Traps punish careless shortcuts; gems reward exploring dead ends.
  const ends = shuffledCopy(random, deadEnds(maze).filter(free));
  const gems = [];
  for (let i = 0; i < Math.min(levelSpec.gems, ends.length); i++) gems.push(claim(ends[i]));
  const trapSpots = shuffledCopy(random, ranked.filter((c) => free(c) && c.d > 8));
  const traps = [];
  for (let i = 0; i < Math.min(levelSpec.traps, trapSpots.length); i++) traps.push(claim(trapSpots[i]));
  const bombSpots = shuffledCopy(random, ends.filter(free));
  const bombPickups = [];
  for (let i = 0; i < Math.min(levelSpec.bombPickups, bombSpots.length); i++) bombPickups.push(claim(bombSpots[i]));

  return {
    width, height, cells, start, exit, door, key, portals, traps, gems,
    bombPickups, solutionLength: ranked[0].d, seed,
  };
}
