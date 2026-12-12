// layout.js — where everything sits on the 1280x720 stage: a big HUD bar
// on top, the maze filling the left, and a side panel holding the minimap
// that fills as you explore, the objective, a legend and the controls.

export const STAGE = { width: 1280, height: 720 };
export const HUD_BAR = { x: 0, y: 0, width: 1280, height: 86 };
export const MAZE_PANEL = { x: 16, y: 100, width: 884, height: 604 };
export const SIDE_PANEL = { x: 916, y: 100, width: 348, height: 604 };

export function mazeLayout(maze) {
  const cell = Math.floor(Math.min(
    (MAZE_PANEL.width - 24) / maze.width,
    (MAZE_PANEL.height - 24) / maze.height,
  ));
  const width = cell * maze.width;
  const height = cell * maze.height;
  return {
    cell,
    originX: MAZE_PANEL.x + Math.floor((MAZE_PANEL.width - width) / 2),
    originY: MAZE_PANEL.y + Math.floor((MAZE_PANEL.height - height) / 2),
    width,
    height,
  };
}

export function cellCentre(layout, cellX, cellY) {
  return {
    x: layout.originX + (cellX + 0.5) * layout.cell,
    y: layout.originY + (cellY + 0.5) * layout.cell,
  };
}

export function pixelToCell(layout, maze, px, py) {
  const x = Math.floor((px - layout.originX) / layout.cell);
  const y = Math.floor((py - layout.originY) / layout.cell);
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) return null;
  return { x, y };
}

export function minimapLayout(maze) {
  const box = { x: SIDE_PANEL.x + 18, y: SIDE_PANEL.y + 72, width: SIDE_PANEL.width - 36, height: 224 };
  const cell = Math.min(box.width / maze.width, box.height / maze.height);
  const width = cell * maze.width;
  const height = cell * maze.height;
  return {
    cell,
    originX: box.x + (box.width - width) / 2,
    originY: box.y + (box.height - height) / 2,
    width,
    height,
    box,
  };
}
