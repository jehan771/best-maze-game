// pathfind.js — breadth-first routes for click-to-walk, the autopilot
// that stages screenshots, and the solver bot used to playtest levels.

import { DIRECTIONS, cellKey, isFloor } from './maze-gen.js';

export function findPath(maze, from, to, blockedCells) {
  if (from.x === to.x && from.y === to.y) return [{ x: from.x, y: from.y }];
  const cameFrom = new Map();
  const seen = new Set([cellKey(from.x, from.y)]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    for (const dir of DIRECTIONS) {
      const nx = here.x + dir.dx;
      const ny = here.y + dir.dy;
      const key = cellKey(nx, ny);
      if (seen.has(key) || !isFloor(maze, nx, ny)) continue;
      if (blockedCells && blockedCells.has(key) && !(nx === to.x && ny === to.y)) continue;
      seen.add(key);
      cameFrom.set(key, here);
      if (nx === to.x && ny === to.y) {
        const path = [{ x: nx, y: ny }];
        let cursor = here;
        while (cursor) {
          path.unshift({ x: cursor.x, y: cursor.y });
          cursor = cameFrom.get(cellKey(cursor.x, cursor.y));
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function solutionRoute(state) {
  // The honest route a good player takes: key first (when locked), then gate.
  const maze = state.maze;
  const blocked = new Set();
  if (maze.door && !state.doorOpen) blocked.add(cellKey(maze.door.x, maze.door.y));
  let route = [];
  let cursor = { x: state.player.cellX, y: state.player.cellY };
  if (maze.key && !state.hasKey && !state.keyTaken) {
    const toKey = findPath(maze, cursor, maze.key, blocked);
    if (toKey) { route = route.concat(toKey); cursor = maze.key; }
  }
  // By the time the keeper leaves the key cell the key is in hand, so the
  // door is passable on the second leg even though it is locked right now.
  const willHoldKey = state.hasKey || state.keyTaken || (maze.key && route.length > 0);
  const toExit = findPath(maze, cursor, maze.exit, willHoldKey ? null : blocked);
  if (toExit) route = route.concat(route.length ? toExit.slice(1) : toExit);
  return route;
}

export function reachableFloorCount(maze, from, blockedCells) {
  const seen = new Set([cellKey(from.x, from.y)]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    for (const dir of DIRECTIONS) {
      const nx = here.x + dir.dx;
      const ny = here.y + dir.dy;
      const key = cellKey(nx, ny);
      if (seen.has(key) || !isFloor(maze, nx, ny)) continue;
      if (blockedCells && blockedCells.has(key)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen.size;
}
