// Glass HUD: heading tape, speed/altitude tapes, artificial horizon, fuel/damage/ice
// bars, objective marker, mission banner and title / end screens.
function box(ctx, x, y, w, h, fill = 'rgba(6,14,30,0.62)') {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,255,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
}
function text(ctx, s, x, y, size, color = '#cfe8ff', align = 'center', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawHUD(ctx, w, h, state, mission, project, t) {
  const hdg = ((state.heading * 180 / Math.PI) % 360 + 360) % 360;
  // Heading tape.
  box(ctx, w / 2 - 190, 14, 380, 44);
  for (let d = -40; d <= 40; d += 5) {
    const val = ((Math.round(hdg / 5) * 5 + d) % 360 + 360) % 360;
    const x = w / 2 + (d - (hdg - Math.round(hdg / 5) * 5)) * 4.2;
    ctx.strokeStyle = 'rgba(180,225,255,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, val % 30 === 0 ? 30 : 38); ctx.stroke();
    if (val % 30 === 0) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[val] || String(val / 10).padStart(2, '0');
      text(ctx, label, x, 28, 14, '#ffe2a8');
    }
  }
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 14); ctx.lineTo(w / 2 + 8, 14); ctx.lineTo(w / 2, 26); ctx.closePath(); ctx.fill();
  text(ctx, String(Math.round(hdg)).padStart(3, '0') + '°', w / 2, 76, 17, '#ffffff');
  // Speed tape (left) and altitude tape (right).
  tape(ctx, 26, h * 0.30, h * 0.40, state.speed, 20, 'kt', '#7fe0a8');
  tape(ctx, w - 104, h * 0.30, h * 0.40, state.y * 3.28, 200, 'ft', '#8fd0ff');
  // Vertical speed + throttle readouts.
  box(ctx, 26, h * 0.73, 118, 58);
  text(ctx, 'V/S ' + (state.vy >= 0 ? '+' : '') + Math.round(state.vy * 197), 85, h * 0.73 + 24, 16);
  text(ctx, 'THR ' + Math.round(state.throttle * 100) + '%', 85, h * 0.73 + 47, 16, '#ffb347');
  // Artificial horizon.
  const ax = w - 150, ay = h * 0.80, ar = 46;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 6.29); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-state.roll);
  ctx.fillStyle = '#1d4e89'; ctx.fillRect(-ar, -ar + state.pitch * 90, ar * 2, ar * 2);
  ctx.fillStyle = '#6b4a26'; ctx.fillRect(-ar, state.pitch * 90, ar * 2, ar * 2);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-ar, state.pitch * 90); ctx.lineTo(ar, state.pitch * 90); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 26, ay); ctx.lineTo(ax - 8, ay); ctx.lineTo(ax, ay + 7);
  ctx.lineTo(ax + 8, ay); ctx.lineTo(ax + 26, ay); ctx.stroke();
  // Fuel / damage / ice bars.
  bar(ctx, w / 2 - 240, h - 40, 150, 'FUEL', state.fuel / 100, state.fuel < 22 ? '#ff4455' : '#ffb347');
  bar(ctx, w / 2 - 75, h - 40, 150, 'HULL', 1 - state.damage / 100, state.damage > 55 ? '#ff4455' : '#7fe0a8');
  bar(ctx, w / 2 + 90, h - 40, 150, 'ICE', state.ice, '#a8dcff');
  // Gear / flap / engine annunciators.
  text(ctx, state.gear > 0.9 ? 'GEAR ▼' : state.gear < 0.1 ? 'GEAR ▲' : 'GEAR …',
    w / 2 - 165, h - 70, 14, state.gear > 0.9 ? '#7fe0a8' : '#8fa3c8');
  text(ctx, 'FLAP ' + Math.round(state.flaps * 30) + '°', w / 2, h - 70, 14, '#8fd0ff');
  if (state.engineOut) text(ctx, 'ENG 2 OUT', w / 2 + 165, h - 70, 14, Math.sin(t * 5) > 0 ? '#ff4455' : '#7a2430');
  // Objective marker.
  if (mission && mission.target) {
    const p = project(mission.target.x, mission.target.y || 0, mission.target.z);
    const dist = Math.hypot(mission.target.x - state.x, mission.target.z - state.z);
    if (p) {
      const pulse = 13 + Math.sin(t * 4) * 3;
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1] - pulse); ctx.lineTo(p[0] + pulse, p[1]);
      ctx.lineTo(p[0], p[1] + pulse); ctx.lineTo(p[0] - pulse, p[1]);
      ctx.closePath(); ctx.stroke();
      text(ctx, mission.target.label + '  ' + (dist / 1000).toFixed(1) + ' km', p[0], p[1] - pulse - 8, 15, '#ffd98a');
    }
  }
  // Mission banner + score.
  if (mission) {
    box(ctx, w / 2 - 330, 92, 660, 52);
    text(ctx, mission.title, w / 2, 114, 19, '#ffffff');
    text(ctx, mission.brief, w / 2, 136, 14.5, '#a8c8e8', 'center', false);
  }
  box(ctx, w - 196, 14, 170, 44);
  text(ctx, 'SCORE ' + state.score, w - 111, 43, 19, '#ffe2a8');
  if (state.message && t < state.messageUntil) {
    box(ctx, w / 2 - 320, h * 0.20, 640, 46, 'rgba(40,24,4,0.72)');
    text(ctx, state.message, w / 2, h * 0.20 + 30, 19, '#ffd98a');
  }
  if (state.stall) text(ctx, '⚠ STALL', w / 2, h * 0.34, 30, Math.sin(t * 8) > 0 ? '#ff4455' : '#7a2430');
}

function tape(ctx, x, y, hh, value, step, unit, color) {
  box(ctx, x, y, 78, hh);
  const mid = y + hh / 2, pxPer = hh / (step * 6);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y + 4, 78, hh - 8); ctx.clip();
  const base = Math.round(value / step) * step;
  for (let k = -4; k <= 4; k++) {
    const v = base + k * step;
    if (v < 0) continue;
    const yy = mid - (v - value) * pxPer;
    ctx.strokeStyle = 'rgba(180,225,255,0.7)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 22, yy); ctx.stroke();
    text(ctx, String(Math.round(v)), x + 50, yy + 5, 14, '#cfe8ff');
  }
  ctx.restore();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(x + 78, mid - 9); ctx.lineTo(x + 78, mid + 9); ctx.lineTo(x + 64, mid); ctx.closePath(); ctx.fill();
  box(ctx, x - 4, mid - 17, 66, 34, 'rgba(10,24,48,0.9)');
  text(ctx, String(Math.round(value)), x + 29, mid + 7, 20, color);
  text(ctx, unit, x + 39, y + hh + 20, 13, '#8fa3c8');
}

function bar(ctx, x, y, w, label, frac, color) {
  text(ctx, label, x + w / 2, y - 6, 12.5, '#8fa3c8');
  ctx.fillStyle = 'rgba(10,20,40,0.8)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, Math.min(1, frac)) * w, 13, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,255,0.4)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.stroke();
}

export function drawTitle(ctx, w, h, t) {
  ctx.fillStyle = 'rgba(4,8,20,0.45)'; ctx.fillRect(0, 0, w, h);
  text(ctx, 'NIGHT FREIGHT', w / 2, h * 0.24, Math.min(84, w * 0.07), '#ffffff');
  text(ctx, 'T H E   L O N G   H A U L', w / 2, h * 0.24 + 46, 24, '#ffb347');
  text(ctx, 'Four night sorties in a twin-engine freighter: a foggy ILS approach, a cargo drop', w / 2, h * 0.40, 19, '#cfe8ff', 'center', false);
  text(ctx, 'to a lit ship, an engine-out glide, and a low-fuel divert. Fuel, ice and hull', w / 2, h * 0.40 + 28, 19, '#cfe8ff', 'center', false);
  text(ctx, 'damage turn every sortie into decisions.', w / 2, h * 0.40 + 56, 19, '#cfe8ff', 'center', false);
  const lines = [
    '↑ ↓  pitch      ← → / A D  bank & turn      W / S  throttle',
    'G  gear      F  flaps      SPACE  drop cargo / brake      C  cockpit ⇄ chase',
    'Mouse drag  look around      R  restart sortie      ENTER  start',
  ];
  lines.forEach((l, i) => text(ctx, l, w / 2, h * 0.56 + i * 32, 18, '#a8dcff', 'center', false));
  if (Math.sin(t * 2.6) > -0.3) text(ctx, 'PRESS ENTER TO FLY', w / 2, h * 0.80, 28, '#ffe2a8');
}

export function drawEnd(ctx, w, h, state, won) {
  ctx.fillStyle = 'rgba(4,8,20,0.55)'; ctx.fillRect(0, 0, w, h);
  text(ctx, won ? '🌅 DAWN DELIVERY COMPLETE' : '💥 SORTIE LOST', w / 2, h * 0.34, 46, won ? '#ffe2a8' : '#ff7788');
  text(ctx, state.endReason || '', w / 2, h * 0.34 + 48, 20, '#cfe8ff', 'center', false);
  text(ctx, 'Final score  ' + state.score + '      Hull ' + Math.round(100 - state.damage) + '%      Fuel ' + Math.round(state.fuel) + '%',
    w / 2, h * 0.34 + 96, 22, '#a8dcff');
  text(ctx, 'Press ENTER to fly the night again', w / 2, h * 0.34 + 150, 19, '#8fa3c8', 'center', false);
}
