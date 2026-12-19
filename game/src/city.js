// The night world: moonlit bay, lit coastal city, runway, ship, lighthouse, alternate strip.
// World axes: x = east, z = north, y = up (metres-ish). project() maps world -> screen.
let seed = 987654;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

export const RUNWAY = { x: 0, z0: 3000, z1: 3950, half: 46 };
export const SHIP = { x: -950, z: 5400 };
export const ALT_STRIP = { x: -1500, z0: 7200, z1: 7900, half: 26 };
export const LIGHTHOUSE = { x: -620, z: 3350 };

const buildings = [];
for (let gx = 0; gx < 26; gx++) for (let gz = 0; gz < 60; gz++) {
  if (rnd() < 0.22) continue;
  const x = 340 + gx * 95 + rnd() * 34, z = 300 + gz * 130 + rnd() * 44;
  const tall = Math.max(0, 1 - Math.hypot(gx - 9, gz - 26) / 20);
  buildings.push({ x, z, w: 34 + rnd() * 30, d: 34 + rnd() * 30, h: 18 + rnd() * 42 + tall * 130, hue: rnd() });
}
const shoreLights = [];
for (let i = 0; i < 130; i++) shoreLights.push({ x: -260 - rnd() * 90, z: 200 + i * 62 + rnd() * 30 });

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function dot(ctx, p, r, color) {
  if (!p) return;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.29); ctx.fill();
}

export function drawWorld(ctx, w, h, state, project, t) {
  const horizon = h * 0.54 + state.pitch * h * 0.55;
  // Ground base: dark land east, bay water west (split by the shoreline at x=-260).
  const shoreNear = project(-260, 0, state.z - 200), shoreFar = project(-260, 0, state.z + 9000);
  ctx.fillStyle = '#12203c'; ctx.fillRect(0, horizon, w, h - horizon);
  if (shoreNear && shoreFar) {
    poly(ctx, [[0, h], [shoreNear[0], h], [shoreFar[0], shoreFar[1]], [0, shoreFar[1]]], '#0a2748');
    // Moon glitter on the water.
    ctx.fillStyle = 'rgba(190,214,255,0.5)';
    for (let i = 0; i < 90; i++) {
      const gz = state.z + 250 + ((i * 137) % 5200);
      const gx = -420 - ((i * 89) % 1500) + Math.sin(t * 2 + i) * 14;
      const p = project(gx, 0, gz);
      if (p && p[1] > horizon) ctx.fillRect(p[0] - 7, p[1], 14, 1.6);
    }
  }
  for (const s of shoreLights) {
    const p = project(s.x, 2, s.z);
    if (p && p[2] < 7000) dot(ctx, p, Math.max(1, 90 / p[2]), 'rgba(255,196,110,0.9)');
  }
  // City blocks, far to near, with lit windows.
  const vis = buildings
    .map(b => ({ b, p: project(b.x, 0, b.z) }))
    .filter(o => o.p && o.p[2] > 60 && o.p[2] < 7500 && o.p[0] > -220 && o.p[0] < w + 220)
    .sort((a, b2) => b2.p[2] - a.p[2]);
  for (const { b, p } of vis) {
    const c = [
      project(b.x - b.w / 2, 0, b.z - b.d / 2), project(b.x + b.w / 2, 0, b.z - b.d / 2),
      project(b.x + b.w / 2, b.h, b.z - b.d / 2), project(b.x - b.w / 2, b.h, b.z - b.d / 2),
      project(b.x - b.w / 2, b.h, b.z + b.d / 2), project(b.x + b.w / 2, b.h, b.z + b.d / 2),
    ];
    if (c.some(q => !q)) continue;
    const shade = 16 + b.hue * 14;
    poly(ctx, [c[0], c[1], c[2], c[3]], `rgb(${shade},${shade + 8},${shade + 26})`);
    poly(ctx, [c[3], c[2], c[5], c[4]], `rgb(${shade + 12},${shade + 18},${shade + 36})`);
    if (p[2] < 2600) {
      const rows = Math.min(9, Math.floor(b.h / 16)), cols = 4;
      for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
        if ((r * 7 + col * 3 + Math.floor(b.x)) % 3 === 0) continue;
        const fx = (col + 0.5) / cols, fy = (r + 0.5) / rows;
        const wx = c[0][0] + (c[1][0] - c[0][0]) * fx, wy = c[0][1] + (c[3][1] - c[0][1]) * fy;
        ctx.fillStyle = (r + col) % 4 ? 'rgba(255,205,120,0.95)' : 'rgba(180,220,255,0.95)';
        const s = Math.max(1.1, 260 / p[2]);
        ctx.fillRect(wx, wy, s, s * 1.3);
      }
    }
    if (b.h > 155) dot(ctx, project(b.x, b.h + 3, b.z), 2.2, Math.sin(t * 2.4 + b.x) > 0 ? '#ff4455' : 'rgba(255,68,85,0.25)');
  }
  ctx.fillStyle = 'rgba(255,196,110,0.32)';
  for (let gx = -200; gx < 2800; gx += 170) for (let gz = Math.floor(state.z / 120) * 120; gz < state.z + 5200; gz += 170) {
    if (Math.abs(gx) < 300 && gz > 1700 && gz < 4300) continue;
    const p = project(gx + ((gz * 7) % 40), 1, gz);
    if (p && p[0] > 0 && p[0] < w && p[1] < h) ctx.fillRect(p[0], p[1], Math.max(1, 160 / p[2]), Math.max(1, 160 / p[2]));
  }
  drawRunway(ctx, state, project, RUNWAY, t, true);
  drawRunway(ctx, state, project, ALT_STRIP, t, false);
  drawShip(ctx, project, t);
  drawLighthouse(ctx, project, t);
}

function drawRunway(ctx, state, project, r, t, main) {
  const a = project(r.x - r.half, 0, r.z0), b = project(r.x + r.half, 0, r.z0);
  const c = project(r.x + r.half, 0, r.z1), d = project(r.x - r.half, 0, r.z1);
  if (!a || !b || !c || !d) return;
  poly(ctx, [a, b, c, d], main ? '#2a3854' : '#222f47');
  // Centreline dashes + threshold bars.
  ctx.fillStyle = 'rgba(240,246,255,0.9)';
  for (let z = r.z0 + 60; z < r.z1 - 40; z += 90) {
    const p1 = project(r.x - 1.6, 0, z), p2 = project(r.x + 1.6, 0, z + 42);
    if (p1 && p2) ctx.fillRect(p1[0], p2[1], Math.max(1, p2[0] - p1[0]), Math.max(1, p1[1] - p2[1]));
  }
  // Edge + approach lights (the rabbit: sequenced flashers on final).
  for (let z = r.z0; z <= r.z1; z += 95) {
    dot(ctx, project(r.x - r.half - 6, 1, z), 3.4, '#ffe9b0');
    dot(ctx, project(r.x + r.half + 6, 1, z), 3.4, '#ffe9b0');
  }
  if (main) {
    for (let i = 1; i <= 7; i++) {
      const z = r.z0 - i * 95;
      const on = Math.floor(t * 2.2 + i) % 7 === 0;
      dot(ctx, project(r.x, 1, z), on ? 6 : 3, on ? '#ffffff' : 'rgba(255,220,150,0.75)');
      dot(ctx, project(r.x - 22, 1, z), 1.8, '#ffd98a');
      dot(ctx, project(r.x + 22, 1, z), 1.8, '#ffd98a');
    }
    for (let i = -4; i <= 4; i++) dot(ctx, project(r.x + i * 11, 1, r.z0), 3.6, '#2aff7a');
    // PAPI lights beside the threshold.
    const glideslope = state.y - Math.max(0, (r.z0 - state.z)) * 0.052;
    for (let i = 0; i < 4; i++) {
      const red = glideslope < (i - 1.5) * 14;
      dot(ctx, project(r.x - r.half - 26 - i * 9, 2, r.z0 + 130), 3.2, red ? '#ff3344' : '#ffffff');
    }
  }
}

function drawShip(ctx, project, t) {
  const hull = [project(SHIP.x - 135, 0, SHIP.z - 26), project(SHIP.x + 135, 0, SHIP.z - 26),
    project(SHIP.x + 135, 16, SHIP.z - 26), project(SHIP.x - 135, 16, SHIP.z - 26)];
  if (hull.some(p => !p)) return;
  poly(ctx, hull, '#232c42');
  const deck = [project(SHIP.x - 135, 16, SHIP.z - 26), project(SHIP.x + 135, 16, SHIP.z - 26),
    project(SHIP.x + 135, 16, SHIP.z + 26), project(SHIP.x - 135, 16, SHIP.z + 26)];
  if (!deck.some(p => !p)) poly(ctx, deck, '#2e3a58');
  // Lit cargo-drop ring on deck.
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = i / 28 * Math.PI * 2;
    const p = project(SHIP.x + Math.cos(a) * 64, 17, SHIP.z + Math.sin(a) * 27);
    if (!p) continue;
    if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
  }
  ctx.stroke();
  for (let i = -3; i <= 3; i++) dot(ctx, project(SHIP.x + i * 26, 20, SHIP.z - 26), 2.4, '#ffd98a');
  dot(ctx, project(SHIP.x, 52, SHIP.z), 3, Math.sin(t * 3) > 0 ? '#ff4455' : 'rgba(255,68,85,0.3)');
  const mast = project(SHIP.x, 52, SHIP.z), base = project(SHIP.x, 16, SHIP.z);
  if (mast && base) { ctx.strokeStyle = '#3a4767'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(mast[0], mast[1]); ctx.stroke(); }
}

function drawLighthouse(ctx, project, t) {
  const base = project(LIGHTHOUSE.x, 0, LIGHTHOUSE.z), top = project(LIGHTHOUSE.x, 74, LIGHTHOUSE.z);
  if (!base || !top) return;
  const bw = Math.max(3, 2600 / base[2]);
  ctx.fillStyle = '#cfd8ea';
  ctx.beginPath(); ctx.moveTo(base[0] - bw, base[1]); ctx.lineTo(base[0] + bw, base[1]);
  ctx.lineTo(top[0] + bw * 0.55, top[1]); ctx.lineTo(top[0] - bw * 0.55, top[1]); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c33b4a';
  ctx.fillRect(top[0] - bw * 0.8, top[1] + (base[1] - top[1]) * 0.3, bw * 1.6, (base[1] - top[1]) * 0.16);
  ctx.fillRect(top[0] - bw * 0.95, top[1] + (base[1] - top[1]) * 0.62, bw * 1.9, (base[1] - top[1]) * 0.16);
  const ang = t * 0.55;
  const beam = ctx.createLinearGradient(top[0], top[1], top[0] + Math.cos(ang) * 460, top[1] + Math.sin(ang) * 60);
  beam.addColorStop(0, 'rgba(255,240,190,0.5)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(top[0], top[1]);
  ctx.lineTo(top[0] + Math.cos(ang) * 460, top[1] + Math.sin(ang) * 60 - 26);
  ctx.lineTo(top[0] + Math.cos(ang) * 460, top[1] + Math.sin(ang) * 60 + 26);
  ctx.closePath(); ctx.fill();
  dot(ctx, top, 4.5, '#fff3c4');
}
