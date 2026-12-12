// palette.js — Lanterndeep's own colours: deep indigo stone, warm
// parchment corridors where the lantern has been, cold blue-grey where it
// has not, and a gold gate that stays findable from across the room.

export const PALETTE = {
  ink: '#0a0e1a',
  panel: '#131c38',
  panelEdge: '#2b3a6e',
  wall: '#33448a',
  wallTop: '#4a5fb0',
  wallShadow: '#1d2952',
  floorSeen: '#f2dfae',
  floorSeenAlt: '#ecd49c',
  floorUnseen: '#5a6b9e',
  floorUnseenAlt: '#52639a',
  trail: 'rgba(146, 96, 32, 0.35)',
  gold: '#ffd166',
  goldDeep: '#e09f1f',
  brass: '#ffb703',
  teal: '#2ee6c8',
  violet: '#b388ff',
  trap: '#ef476f',
  gem: '#4cc9f0',
  text: '#f4f6ff',
  textDim: '#aebbe8',
  good: '#7bf1a8',
  bad: '#ff8fab',
};

export function roundedPanel(ctx, x, y, width, height, radius, fill, edge) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
