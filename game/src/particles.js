// particles.js — lantern sparks, pickup bursts, trap flashes and the
// confetti that lands the finish. Pure canvas, no images.

export function makeParticleField() {
  return { sparks: [], bursts: [], confetti: [], flashes: [], floaters: [] };
}

export function spawnFloater(field, x, y, text, colour) {
  field.floaters.push({ x, y, text, colour, life: 0, ttl: 1.5 });
}

export function spawnBurst(field, x, y, colour, count) {
  for (let i = 0; i < (count || 18); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 120;
    field.bursts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0,
      ttl: 0.5 + Math.random() * 0.5,
      size: 2 + Math.random() * 3,
      colour,
    });
  }
}

export function spawnFlash(field, x, y, colour) {
  field.flashes.push({ x, y, life: 0, ttl: 0.45, colour });
}

export function spawnConfetti(field, width, count) {
  const colours = ['#ffd166', '#7bf1a8', '#6ecbff', '#ff8fab', '#c3a6ff'];
  for (let i = 0; i < (count || 130); i++) {
    field.confetti.push({
      x: Math.random() * width,
      y: -20 - Math.random() * 220,
      vx: -30 + Math.random() * 60,
      vy: 90 + Math.random() * 130,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: -6 + Math.random() * 12,
      size: 5 + Math.random() * 6,
      colour: colours[i % colours.length],
    });
  }
}

export function driftLanternSparks(field, x, y, dt, width, height) {
  if (Math.random() < dt * 14) {
    field.sparks.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 22,
      life: 0,
      ttl: 0.9 + Math.random() * 0.9,
      size: 1.4 + Math.random() * 2.2,
    });
  }
  if (field.sparks.length > 90) field.sparks.splice(0, field.sparks.length - 90);
  void width; void height;
}

export function updateParticles(field, dt, height) {
  for (const list of [field.sparks, field.bursts]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (list === field.bursts) p.vy += 260 * dt;
      if (p.life >= p.ttl) list.splice(i, 1);
    }
  }
  for (let i = field.floaters.length - 1; i >= 0; i--) {
    const f = field.floaters[i];
    f.life += dt;
    f.y -= 34 * dt;
    if (f.life >= f.ttl) field.floaters.splice(i, 1);
  }
  for (let i = field.flashes.length - 1; i >= 0; i--) {
    field.flashes[i].life += dt;
    if (field.flashes[i].life >= field.flashes[i].ttl) field.flashes.splice(i, 1);
  }
  for (let i = field.confetti.length - 1; i >= 0; i--) {
    const c = field.confetti[i];
    c.x += c.vx * dt + Math.sin(c.spin) * 24 * dt;
    c.y += c.vy * dt;
    c.spin += c.spinSpeed * dt;
    if (c.y > height + 30) field.confetti.splice(i, 1);
  }
}

export function drawParticles(ctx, field) {
  for (const flash of field.flashes) {
    const t = flash.life / flash.ttl;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.55;
    ctx.fillStyle = flash.colour;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, 14 + t * 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const spark of field.sparks) {
    const t = spark.life / spark.ttl;
    ctx.save();
    ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, t)) * 0.9;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const p of field.bursts) {
    const t = p.life / p.ttl;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of field.floaters) {
    const t = f.life / f.ttl;
    ctx.save();
    ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.font = 'bold 21px Verdana, Geneva, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10, 14, 26, 0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  for (const c of field.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}
