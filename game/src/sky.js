// Night sky: gradient, stars, moon, distant ridge line and drifting cloud banks.
const stars = [];
let seed = 1234567;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
for (let i = 0; i < 420; i++) stars.push({ x: rnd(), y: rnd() * 0.62, r: 0.6 + rnd() * 1.5, tw: rnd() * 6.28 });

export function drawSky(ctx, w, h, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#03061a'); g.addColorStop(0.42, '#0a1738');
  g.addColorStop(0.62, '#1b2c55'); g.addColorStop(0.72, '#3a3a5e'); g.addColorStop(1, '#0a1020');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const horizon = h * 0.54 + state.pitch * h * 0.55;
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.globalAlpha = a * Math.max(0, 1 - s.y * 1.15);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath(); ctx.arc(s.x * w, s.y * horizon, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon with halo, fixed to the north-east sky.
  const mx = w * 0.80 - Math.sin(state.heading) * w * 0.25, my = h * 0.15;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 130);
  halo.addColorStop(0, 'rgba(220,232,255,0.55)'); halo.addColorStop(1, 'rgba(220,232,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 130, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(180,196,228,0.5)';
  for (const [dx, dy, r] of [[-9, -6, 6], [8, 9, 4.5], [12, -11, 3.5], [-3, 14, 3]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 6.29); ctx.fill();
  }
  // Far ridge silhouette.
  ctx.fillStyle = '#101c3a';
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= w; x += 32) {
    const n = Math.sin(x * 0.011 + state.heading * 3) * 26 + Math.sin(x * 0.004 - 1.7) * 38;
    ctx.lineTo(x, horizon - 34 - Math.abs(n));
  }
  ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
  // Cloud banks: soft ellipses that thicken with fog.
  const fog = state.fog;
  ctx.fillStyle = `rgba(150,168,205,${0.05 + fog * 0.13})`;
  for (let i = 0; i < 8; i++) {
    const cx = ((i * 173 + t * (4 + i)) % (w + 360)) - 180;
    const cy = horizon - 60 - (i % 5) * 42 + Math.sin(i * 2.4) * 14;
    ctx.beginPath(); ctx.ellipse(cx, cy, 190 + (i % 4) * 60, 10 + (i % 3) * 5, 0, 0, 6.29); ctx.fill();
  }
  return horizon;
}
