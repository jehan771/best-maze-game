// render-maze.js — draws the maze itself: indigo stone walls, parchment
// corridors the lantern has lit, cold corridors still in fog, the glowing
// exit gate, key, locked door, moon portals, spike traps, gems, bombs,
// the walked trail and the lantern keeper.

import { WALL, cellKey } from './maze-gen.js';
import { MAZE_PANEL, cellCentre } from './layout.js';
import { PALETTE, roundedPanel } from './palette.js';

export function drawMazePanel(ctx, state, layout, now) {
  roundedPanel(ctx, MAZE_PANEL.x, MAZE_PANEL.y, MAZE_PANEL.width, MAZE_PANEL.height, 16, PALETTE.panel, PALETTE.panelEdge);
  drawCells(ctx, state, layout);
  drawTrail(ctx, state, layout);
  drawPickupsAndHazards(ctx, state, layout, now);
  drawExitGate(ctx, state, layout, now);
  drawLanternGlow(ctx, state, layout, now);
  drawKeeper(ctx, state, layout, now);
}

function drawCells(ctx, state, layout) {
  const { maze } = state;
  const cell = layout.cell;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const px = layout.originX + x * cell;
      const py = layout.originY + y * cell;
      const seen = state.explored.has(cellKey(x, y));
      if (maze.cells[y * maze.width + x] === WALL) {
        ctx.fillStyle = seen ? PALETTE.wall : PALETTE.wallShadow;
        ctx.fillRect(px, py, cell, cell);
        if (seen) {
          ctx.fillStyle = PALETTE.wallTop;
          ctx.fillRect(px, py, cell, Math.max(2, cell * 0.18));
        }
      } else {
        const alt = (x + y) % 2 === 0;
        ctx.fillStyle = seen
          ? (alt ? PALETTE.floorSeen : PALETTE.floorSeenAlt)
          : (alt ? PALETTE.floorUnseen : PALETTE.floorUnseenAlt);
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(10, 14, 26, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(layout.originX, layout.originY, layout.width, layout.height);
  ctx.restore();
}

function drawTrail(ctx, state, layout) {
  ctx.save();
  ctx.fillStyle = PALETTE.trail;
  for (const step of state.trail) {
    const c = cellCentre(layout, step.x, step.y);
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(2, layout.cell * 0.13), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPickupsAndHazards(ctx, state, layout, now) {
  const { maze } = state;
  for (const key of state.gemsLeft) {
    const [x, y] = key.split(',').map(Number);
    drawGem(ctx, cellCentre(layout, x, y), layout.cell, now);
  }
  for (const key of state.trapsLeft) {
    const [x, y] = key.split(',').map(Number);
    drawTrap(ctx, cellCentre(layout, x, y), layout.cell);
  }
  for (const key of state.bombPickupsLeft) {
    const [x, y] = key.split(',').map(Number);
    drawBombPickup(ctx, cellCentre(layout, x, y), layout.cell);
  }
  maze.portals.forEach((portal, i) => {
    drawPortal(ctx, cellCentre(layout, portal.x, portal.y), layout.cell, now, i);
  });
  if (maze.door && !state.doorOpen) {
    drawLockedDoor(ctx, cellCentre(layout, maze.door.x, maze.door.y), layout.cell, now);
  }
  if (maze.key && !state.keyTaken) {
    drawBrassKey(ctx, cellCentre(layout, maze.key.x, maze.key.y), layout.cell, now);
  }
}

export function drawExitGate(ctx, state, layout, now) {
  const c = cellCentre(layout, state.maze.exit.x, state.maze.exit.y);
  const cell = layout.cell;
  const pulse = 0.5 + 0.5 * Math.sin(now * 3.2);
  ctx.save();
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, cell * (1.5 + pulse * 0.5));
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.85)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, cell * (1.5 + pulse * 0.5), 0, Math.PI * 2);
  ctx.fill();
  // Gate arch: two posts, a lintel and a bright doorway.
  const w = cell * 0.78;
  const h = cell * 0.92;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.roundRect(c.x - w / 2, c.y - h / 2, w, h, w * 0.42);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldDeep;
  ctx.lineWidth = Math.max(2.5, cell * 0.11);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(c.x, c.y - h * 0.08, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4d00';
  ctx.font = 'bold ' + Math.max(10, cell * 0.34) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', c.x, c.y + h * 0.34);
  ctx.restore();
}

export function drawBrassKey(ctx, c, cell, now) {
  const bob = Math.sin(now * 4) * cell * 0.05;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.rotate(-0.6);
  ctx.strokeStyle = PALETTE.brass;
  ctx.fillStyle = PALETTE.brass;
  ctx.lineWidth = Math.max(2.5, cell * 0.13);
  ctx.beginPath();
  ctx.arc(-cell * 0.16, 0, cell * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cell * 0.34, 0);
  ctx.stroke();
  ctx.fillRect(cell * 0.2, 0, cell * 0.09, cell * 0.18);
  ctx.fillRect(cell * 0.31, 0, cell * 0.09, cell * 0.24);
  ctx.restore();
}

export function drawLockedDoor(ctx, c, cell, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 2.4);
  ctx.save();
  ctx.fillStyle = '#6d3b12';
  ctx.beginPath();
  ctx.roundRect(c.x - cell * 0.42, c.y - cell * 0.46, cell * 0.84, cell * 0.92, 4);
  ctx.fill();
  ctx.strokeStyle = '#3f2208';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 209, 102,' + (0.55 + pulse * 0.45) + ')';
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.beginPath();
  ctx.roundRect(c.x - cell * 0.42, c.y - cell * 0.46, cell * 0.84, cell * 0.92, 4);
  ctx.stroke();
  // Padlock.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.roundRect(c.x - cell * 0.16, c.y - cell * 0.02, cell * 0.32, cell * 0.3, 3);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(2, cell * 0.09);
  ctx.beginPath();
  ctx.arc(c.x, c.y - cell * 0.04, cell * 0.13, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#5c3a00';
  ctx.beginPath();
  ctx.arc(c.x, c.y + cell * 0.12, cell * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPortal(ctx, c, cell, now, index) {
  const colour = index === 0 ? PALETTE.teal : PALETTE.violet;
  ctx.save();
  ctx.translate(c.x, c.y);
  for (let ring = 0; ring < 3; ring++) {
    ctx.save();
    ctx.rotate(now * (ring % 2 === 0 ? 1.6 : -1.2) + ring);
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.95 - ring * 0.25;
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, cell * (0.4 - ring * 0.11), 0.3, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTrap(ctx, c, cell) {
  ctx.save();
  ctx.fillStyle = 'rgba(239, 71, 111, 0.22)';
  ctx.beginPath();
  ctx.arc(c.x, c.y, cell * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.trap;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(c.x + i * cell * 0.26 - cell * 0.11, c.y + cell * 0.3);
    ctx.lineTo(c.x + i * cell * 0.26, c.y - cell * 0.32);
    ctx.lineTo(c.x + i * cell * 0.26 + cell * 0.11, c.y + cell * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawGem(ctx, c, cell, now) {
  const bob = Math.sin(now * 3 + c.x * 0.05) * cell * 0.04;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = PALETTE.gem;
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.34);
  ctx.lineTo(cell * 0.24, -cell * 0.05);
  ctx.lineTo(0, cell * 0.36);
  ctx.lineTo(-cell * 0.24, -cell * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(-cell * 0.07, -cell * 0.12, cell * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBombPickup(ctx, c, cell) {
  ctx.save();
  ctx.fillStyle = '#232946';
  ctx.beginPath();
  ctx.arc(c.x, c.y + cell * 0.08, cell * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d1126';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - cell * 0.2);
  ctx.quadraticCurveTo(c.x + cell * 0.18, c.y - cell * 0.42, c.x + cell * 0.3, c.y - cell * 0.34);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(c.x + cell * 0.32, c.y - cell * 0.33, cell * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(c.x - cell * 0.11, c.y - cell * 0.04, cell * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLanternGlow(ctx, state, layout, now) {
  const p = state.player;
  const c = cellCentre(layout, p.pixelX, p.pixelY);
  const flicker = 1 + Math.sin(now * 9) * 0.03 + Math.sin(now * 23) * 0.02;
  ctx.save();
  const glow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, layout.cell * 3.1 * flicker);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.34)');
  glow.addColorStop(0.55, 'rgba(255, 190, 90, 0.14)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, layout.cell * 3.1 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKeeper(ctx, state, layout, now) {
  const p = state.player;
  const c = cellCentre(layout, p.pixelX, p.pixelY);
  const cell = layout.cell;
  const bob = Math.abs(Math.sin(now * 7)) * cell * 0.045;
  const lean = p.facing === 'east' ? 0.08 : p.facing === 'west' ? -0.08 : 0;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  ctx.rotate(lean);
  // Shadow.
  ctx.fillStyle = 'rgba(10, 14, 26, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.4 + bob, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.42);
  ctx.quadraticCurveTo(cell * 0.34, -cell * 0.1, cell * 0.3, cell * 0.38);
  ctx.quadraticCurveTo(0, cell * 0.48, -cell * 0.3, cell * 0.38);
  ctx.quadraticCurveTo(-cell * 0.34, -cell * 0.1, 0, -cell * 0.42);
  ctx.fill();
  ctx.fillStyle = '#c7431f';
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.42);
  ctx.quadraticCurveTo(cell * 0.2, 0, cell * 0.3, cell * 0.38);
  ctx.quadraticCurveTo(cell * 0.1, cell * 0.44, 0, cell * 0.44);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#f2c99b';
  ctx.beginPath();
  ctx.arc(0, -cell * 0.24, cell * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a83a17';
  ctx.lineWidth = Math.max(2.5, cell * 0.1);
  ctx.beginPath();
  ctx.arc(0, -cell * 0.26, cell * 0.21, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.fillStyle = '#26304f';
  const eyeShift = p.facing === 'east' ? cell * 0.05 : p.facing === 'west' ? -cell * 0.05 : 0;
  ctx.beginPath();
  ctx.arc(-cell * 0.07 + eyeShift, -cell * 0.24, Math.max(1.6, cell * 0.035), 0, Math.PI * 2);
  ctx.arc(cell * 0.07 + eyeShift, -cell * 0.24, Math.max(1.6, cell * 0.035), 0, Math.PI * 2);
  ctx.fill();
  // Lantern held out front.
  const lx = cell * 0.34;
  const ly = cell * 0.08 + Math.sin(now * 7) * cell * 0.03;
  ctx.strokeStyle = '#5c3a00';
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.beginPath();
  ctx.moveTo(cell * 0.16, cell * 0.02);
  ctx.lineTo(lx, ly - cell * 0.14);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.roundRect(lx - cell * 0.11, ly - cell * 0.14, cell * 0.22, cell * 0.3, 3);
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = Math.max(1.8, cell * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.arc(lx, ly + cell * 0.01, cell * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
