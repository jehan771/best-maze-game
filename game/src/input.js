// input.js — keyboard (WASD and arrows, held keys keep walking) and
// mouse (click a corridor and the keeper paths there; click the minimap
// to path toward that part of the maze).

import { pixelToCell } from './layout.js';
import { findPath } from './pathfind.js';
import { cellKey } from './maze-gen.js';

const KEY_DIRECTIONS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function makeInput() {
  return { held: [], pressed: new Set() };
}

export function attachInput(input, canvas, hooks) {
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRECTIONS[event.code] || event.code === 'Space') event.preventDefault();
    hooks.onAnyInput();
    if (KEY_DIRECTIONS[event.code] && !input.held.includes(event.code)) {
      input.held.push(event.code);
    }
    if (!event.repeat) input.pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.held = input.held.filter((code) => code !== event.code);
  });
  canvas.addEventListener('pointerdown', (event) => {
    hooks.onAnyInput();
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    hooks.onCanvasClick(px, py);
  });
}

export function heldDirection(input) {
  for (let i = input.held.length - 1; i >= 0; i--) {
    const dir = KEY_DIRECTIONS[input.held[i]];
    if (dir) return { dx: dir[0], dy: dir[1] };
  }
  return null;
}

export function queueWalkTo(state, layout, px, py) {
  const target = pixelToCell(layout, state.maze, px, py);
  if (!target) return false;
  const blocked = new Set();
  if (state.maze.door && !state.doorOpen && !state.hasKey) {
    blocked.add(cellKey(state.maze.door.x, state.maze.door.y));
  }
  const path = findPath(state.maze, { x: state.player.cellX, y: state.player.cellY }, target, blocked);
  if (!path || path.length < 2) return false;
  state.walkQueue = path.slice(1);
  return true;
}
