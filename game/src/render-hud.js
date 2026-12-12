// render-hud.js — the counted run, readable at a glance: level, timer
// against par, move counter, score, keys and bombs in the top bar; the
// fog-of-war minimap, objective, legend and controls in the side panel.

import { WALL, cellKey } from './maze-gen.js';
import { HUD_BAR, SIDE_PANEL, STAGE, minimapLayout } from './layout.js';
import { PALETTE, roundedPanel } from './palette.js';
import { exploredFraction, formatClock } from './state.js';
import { objectiveText } from './levels.js';

const TITLE_FONT = 'bold 34px Georgia, "Times New Roman", serif';
const LABEL_FONT = 'bold 13px Verdana, Geneva, sans-serif';
const VALUE_FONT = 'bold 30px Verdana, Geneva, sans-serif';
const SMALL_FONT = '15px Verdana, Geneva, sans-serif';

export function drawTopHud(ctx, run, now) {
  const state = run.state;
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(HUD_BAR.x, HUD_BAR.y, HUD_BAR.width, HUD_BAR.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = TITLE_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LANTERNDEEP', 22, 34);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Level ' + state.level + ' — ' + state.spec.name, 24, 64);

  const stats = [
    { label: 'TIME', value: formatClock(state.elapsed), sub: 'par ' + formatClock(state.parSeconds), colour: state.elapsed > state.parSeconds ? PALETTE.bad : PALETTE.text },
    { label: 'MOVES', value: String(state.moves), sub: 'par ' + Math.round(state.maze.solutionLength * 1.35), colour: PALETTE.text },
    { label: 'SCORE', value: String(run.totalScore + (state.phase === 'won' ? 0 : state.score)), sub: 'level ' + state.score, colour: PALETTE.gold },
    { label: 'KEY', value: state.hasKey ? 'HELD' : state.keyTaken ? 'USED' : state.maze.key ? '—' : 'NONE', sub: state.doorOpen ? 'door open' : 'door locked', colour: state.hasKey ? PALETTE.brass : PALETTE.textDim },
    { label: 'BOMBS', value: String(state.bombs), sub: 'SPACE = blast', colour: state.bombs > 0 ? PALETTE.teal : PALETTE.textDim },
  ];
  let x = 430;
  for (const stat of stats) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = LABEL_FONT;
    ctx.fillText(stat.label, x, 22);
    ctx.fillStyle = stat.colour;
    ctx.font = VALUE_FONT;
    ctx.fillText(stat.value, x, 50);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '13px Verdana, Geneva, sans-serif';
    ctx.fillText(stat.sub, x, 74);
    x += stat.label === 'TIME' ? 190 : 158;
  }
  // Par bar: gold while under par, red once the clock beats you.
  const parFraction = Math.min(1, state.elapsed / Math.max(1, state.parSeconds));
  ctx.fillStyle = '#26335c';
  ctx.fillRect(0, HUD_BAR.height - 5, HUD_BAR.width, 5);
  ctx.fillStyle = state.elapsed > state.parSeconds ? PALETTE.trap : PALETTE.gold;
  ctx.fillRect(0, HUD_BAR.height - 5, HUD_BAR.width * parFraction, 5);
  void now;
  ctx.restore();
}

export function drawSidePanel(ctx, run, now) {
  const state = run.state;
  roundedPanel(ctx, SIDE_PANEL.x, SIDE_PANEL.y, SIDE_PANEL.width, SIDE_PANEL.height, 16, PALETTE.panel, PALETTE.panelEdge);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px Verdana, Geneva, sans-serif';
  ctx.textAlign = 'left';
  const pct = Math.round(exploredFraction(state) * 100);
  ctx.fillText('MAP — ' + pct + '% explored', SIDE_PANEL.x + 18, SIDE_PANEL.y + 28);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '13px Verdana, Geneva, sans-serif';
  ctx.fillText('the map fills as you walk', SIDE_PANEL.x + 18, SIDE_PANEL.y + 48);
  drawMinimap(ctx, state, now);
  drawObjective(ctx, run);
  drawLegend(ctx, state);
  drawControls(ctx, run);
  ctx.restore();
}

export function drawMinimap(ctx, state, now) {
  const map = minimapLayout(state.maze);
  const { maze } = state;
  ctx.save();
  roundedPanel(ctx, map.box.x - 6, map.box.y - 6, map.box.width + 12, map.box.height + 12, 10, '#0d1430', PALETTE.panelEdge);
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const px = map.originX + x * map.cell;
      const py = map.originY + y * map.cell;
      const seen = state.explored.has(cellKey(x, y));
      if (!seen) {
        ctx.fillStyle = '#1a2447';
      } else if (maze.cells[y * maze.width + x] === WALL) {
        ctx.fillStyle = '#46579c';
      } else {
        ctx.fillStyle = '#e8d194';
      }
      ctx.fillRect(px, py, Math.ceil(map.cell), Math.ceil(map.cell));
    }
  }
  const dot = (cellPos, colour, radius) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(map.originX + (cellPos.x + 0.5) * map.cell, map.originY + (cellPos.y + 0.5) * map.cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  // The gate is always marked: a way out worth hunting for.
  const pulse = 4.5 + Math.sin(now * 3.2) * 1.4;
  dot(maze.exit, PALETTE.gold, pulse + 3);
  dot(maze.exit, '#fff3c4', pulse);
  if (maze.key && !state.keyTaken && state.explored.has(cellKey(maze.key.x, maze.key.y))) dot(maze.key, PALETTE.brass, 4);
  if (maze.door && !state.doorOpen) dot(maze.door, '#c97b2d', 4);
  for (const portal of maze.portals) dot(portal, PALETTE.teal, 3.5);
  dot({ x: state.player.cellX, y: state.player.cellY }, '#ff5d2e', 5.5);
  dot({ x: state.player.cellX, y: state.player.cellY }, '#ffffff', 2.4);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px Verdana, Geneva, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', map.originX + (maze.exit.x + 0.5) * map.cell, map.originY + maze.exit.y * map.cell - 8);
  ctx.restore();
}

function drawObjective(ctx, run) {
  const state = run.state;
  const y = SIDE_PANEL.y + 322;
  roundedPanel(ctx, SIDE_PANEL.x + 18, y, SIDE_PANEL.width - 36, 82, 10, '#1a2750', PALETTE.goldDeep);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px Verdana, Geneva, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', SIDE_PANEL.x + 32, y + 18);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px Verdana, Geneva, sans-serif';
  wrapText(ctx, objectiveText(state), SIDE_PANEL.x + 32, y + 44, SIDE_PANEL.width - 64, 21);
  if (state.message && state.elapsed < state.messageUntil) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 15px Verdana, Geneva, sans-serif';
    wrapText(ctx, state.message, SIDE_PANEL.x + 32, y + 102, SIDE_PANEL.width - 64, 19);
  }
}

function drawLegend(ctx, state) {
  const items = [
    [PALETTE.gold, 'Glowing gate = exit'],
    [PALETTE.brass, 'Brass key opens the door'],
    [PALETTE.teal, 'Moon portals fold the route'],
    [PALETTE.trap, 'Spike trap: -300, +5s'],
    [PALETTE.gem, 'Gem in a dead end: +150'],
  ];
  let y = SIDE_PANEL.y + 450;
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'left';
  for (const [colour, text] of items) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(SIDE_PANEL.x + 30, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(text, SIDE_PANEL.x + 48, y);
    y += 25;
  }
  void state;
}

function drawControls(ctx, run) {
  const y = SIDE_PANEL.y + 578;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '13px Verdana, Geneva, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows walk · click a corridor to path there', SIDE_PANEL.x + 18, y);
  ctx.fillText('SPACE bomb · R restart level · M mute' + (run.muted ? ' (muted)' : ''), SIDE_PANEL.x + 18, y + 20);
}

export function drawWinBanner(ctx, run, now) {
  const state = run.state;
  if (state.phase !== 'won') return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 11, 24, 0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const w = 560;
  const h = 300;
  const x = (STAGE.width - w) / 2;
  const y = (STAGE.height - h) / 2 - 30;
  roundedPanel(ctx, x, y, w, h, 20, '#16224a', PALETTE.gold);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('GATE REACHED!', STAGE.width / 2, y + 56);
  ctx.font = '34px Verdana, Geneva, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('★'.repeat(state.stars) + '☆'.repeat(3 - state.stars), STAGE.width / 2, y + 108);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px Verdana, Geneva, sans-serif';
  ctx.fillText('Time ' + formatClock(state.wonAt) + '  ·  Moves ' + state.moves + '  ·  Par ' + formatClock(state.parSeconds), STAGE.width / 2, y + 156);
  ctx.fillText('Level score ' + state.score + '   Total ' + run.totalScore, STAGE.width / 2, y + 194);
  const blink = Math.sin(now * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 20px Verdana, Geneva, sans-serif';
    ctx.fillText('Press ENTER for level ' + (state.level + 1) + ' — a bigger maze awaits', STAGE.width / 2, y + 248);
  }
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursorY = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}
