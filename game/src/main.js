// main.js — Lanterndeep's game loop: smooth keeper movement between
// cells, held-key walking, click-to-path, event sounds and particles,
// level flow, and the ?shot= staging used for screenshots.

import { newRun, startLevel, tryStep, useBomb, tickClock } from './state.js';
import { mazeLayout, cellCentre, STAGE } from './layout.js';
import { drawMazePanel } from './render-maze.js';
import { drawTopHud, drawSidePanel, drawWinBanner } from './render-hud.js';
import { makeInput, attachInput, heldDirection, queueWalkTo } from './input.js';
import { ensureAudio, setMuted, sound } from './sound.js';
import {
  makeParticleField, spawnBurst, spawnFlash, spawnConfetti, spawnFloater,
  driftLanternSparks, updateParticles, drawParticles,
} from './particles.js';
import { walkRouteFraction, walkToExit } from './autopilot.js';
import { PALETTE } from './palette.js';

const STEP_SECONDS = 0.13;

export function bootGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 20261212);
  const run = newRun(seed);
  const input = makeInput();
  const particles = makeParticleField();
  let stepCooldown = 0;
  let lastTime = performance.now();
  let layout = null;

  startLevel(run, 1);
  stageShotIfAsked(run, params);

  attachInput(input, canvas, {
    onAnyInput() { ensureAudio(); },
    onCanvasClick(px, py) {
      if (run.state.phase === 'won') { nextLevel(); return; }
      if (layout) queueWalkTo(run.state, layout, px, py);
    },
  });

  function nextLevel() {
    startLevel(run, run.level + 1);
    particles.confetti.length = 0;
  }

  function handlePressedKeys() {
    const state = run.state;
    if (input.pressed.has('Space')) {
      if (useBomb(run)) sound.bomb();
    }
    if (input.pressed.has('KeyM')) {
      run.muted = !run.muted;
      setMuted(run.muted);
    }
    if (input.pressed.has('KeyR') && state.phase === 'playing') {
      const keepScore = run.totalScore;
      startLevel(run, run.level);
      run.totalScore = keepScore;
    }
    if ((input.pressed.has('Enter') || input.pressed.has('NumpadEnter')) && state.phase === 'won') {
      nextLevel();
    }
    input.pressed.clear();
  }

  function advanceMovement(dt) {
    const state = run.state;
    stepCooldown -= dt;
    if (state.phase === 'playing' && stepCooldown <= 0) {
      let stepped = false;
      if (state.walkQueue.length > 0) {
        const next = state.walkQueue[0];
        const dx = next.x - state.player.cellX;
        const dy = next.y - state.player.cellY;
        if (Math.abs(dx) + Math.abs(dy) === 1 && tryStep(run, dx, dy)) {
          state.walkQueue.shift();
          stepped = true;
        } else {
          state.walkQueue.length = 0;
        }
      }
      if (!stepped) {
        const dir = heldDirection(input);
        if (dir) {
          state.walkQueue.length = 0;
          stepped = tryStep(run, dir.dx, dir.dy);
          if (!stepped) stepCooldown = 0.16;
        }
      }
      if (stepped) stepCooldown = STEP_SECONDS;
    }
    // Smooth glide toward the current cell so movement answers at once
    // but never teleports (portals snap, on purpose).
    const p = state.player;
    const speed = 9;
    p.pixelX += Math.max(-speed * dt, Math.min(speed * dt, p.cellX - p.pixelX));
    p.pixelY += Math.max(-speed * dt, Math.min(speed * dt, p.cellY - p.pixelY));
  }

  function drainEvents() {
    const state = run.state;
    for (const event of state.events) {
      const c = layout ? cellCentre(layout, event.x, event.y) : { x: 0, y: 0 };
      if (event.type === 'key') { sound.key(); spawnBurst(particles, c.x, c.y, PALETTE.brass, 26); spawnFloater(particles, c.x, c.y - 18, 'KEY +250', PALETTE.brass); }
      else if (event.type === 'door') { sound.door(); spawnBurst(particles, c.x, c.y, '#c97b2d', 22); spawnFloater(particles, c.x, c.y - 18, 'UNLOCKED +200', PALETTE.gold); }
      else if (event.type === 'gem') { sound.gem(); spawnBurst(particles, c.x, c.y, PALETTE.gem, 18); spawnFloater(particles, c.x, c.y - 18, '+150', PALETTE.gem); }
      else if (event.type === 'trap') { sound.trap(); spawnFlash(particles, c.x, c.y, PALETTE.trap); spawnBurst(particles, c.x, c.y, PALETTE.trap, 20); spawnFloater(particles, c.x, c.y - 18, '-300  +5s', PALETTE.bad); }
      else if (event.type === 'portal') { sound.portal(); spawnBurst(particles, c.x, c.y, PALETTE.teal, 30); }
      else if (event.type === 'bomb') { sound.bomb(); spawnFlash(particles, c.x, c.y, '#ffb703'); spawnBurst(particles, c.x, c.y, '#8d99c9', 34); }
      else if (event.type === 'bomb-pickup') { sound.bombPickup(); spawnBurst(particles, c.x, c.y, PALETTE.teal, 16); }
      else if (event.type === 'locked') { sound.locked(); }
      else if (event.type === 'bump') { sound.bump(); }
      else if (event.type === 'win') {
        sound.win();
        spawnConfetti(particles, STAGE.width, 150);
        spawnBurst(particles, c.x, c.y, PALETTE.gold, 40);
      }
    }
    state.events.length = 0;
  }

  function frame(nowMs) {
    const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
    lastTime = nowMs;
    const now = nowMs / 1000;
    handlePressedKeys();
    tickClock(run, dt);
    advanceMovement(dt);
    layout = mazeLayout(run.state.maze);
    drainEvents();
    const keeper = cellCentre(layout, run.state.player.pixelX, run.state.player.pixelY);
    driftLanternSparks(particles, keeper.x, keeper.y, dt, STAGE.width, STAGE.height);
    updateParticles(particles, dt, STAGE.height);

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    drawTopHud(ctx, run, now);
    drawMazePanel(ctx, run.state, layout, now);
    drawSidePanel(ctx, run, now);
    drawParticles(ctx, particles);
    drawWinBanner(ctx, run, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return run;
}

function stageShotIfAsked(run, params) {
  // Screenshot staging through the real rules: ?shot=cover|mid|exit|hard
  const shot = params.get('shot');
  if (!shot) return;
  if (shot === 'cover') {
    // Level 3 mid-run: key held, door still locked, a bomb in hand,
    // portals and traps on the board, minimap part-filled.
    startLevel(run, 3);
    walkRouteFraction(run, 0.45, 0.34);
  } else if (shot === 'mid') {
    startLevel(run, 4);
    walkRouteFraction(run, 0.6, 0.33);
  } else if (shot === 'exit') {
    startLevel(run, 2);
    walkToExit(run, 0.3);
  } else if (shot === 'hard') {
    startLevel(run, 5);
    walkRouteFraction(run, 0.42, 0.38);
  }
}

const canvas = document.getElementById('game-canvas');
if (canvas) bootGame(canvas);
