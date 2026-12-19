// The freighter: a built-up twin-engine cargo plane drawn from chase view,
// plus a lit cockpit panel for cockpit view. Banking, prop blur, nav lights,
// gear and cargo door all reflect live state.
function shape(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

export function drawAircraft(ctx, w, h, state, t) {
  const cx = w / 2 + state.lookX * w * 0.05;
  const cy = h * 0.74 - state.pitch * h * 0.35 + Math.sin(t * 1.7) * 2;
  const s = Math.min(w, h) / 720 * 1.02;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.roll * 0.85);
  ctx.scale(s, s);
  // Exhaust glow / engine wash.
  for (const ex of [-118, 118]) {
    const g = ctx.createRadialGradient(ex, 26, 2, ex, 26, 46);
    g.addColorStop(0, `rgba(255,170,80,${0.10 + state.throttle * 0.22})`);
    g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, 26, 46, 0, 6.29); ctx.fill();
  }
  // Main wing (behind fuselage), slight dihedral, orange tips.
  shape(ctx, [[-268, 6], [-52, -14], [52, -14], [268, 6], [262, 26], [48, 16], [-48, 16], [-262, 26]], '#2b3a5c');
  shape(ctx, [[-268, 6], [-216, 1], [-214, 22], [-262, 26]], '#e8732a');
  shape(ctx, [[268, 6], [216, 1], [214, 22], [262, 26]], '#e8732a');
  // Aileron deflection with roll input.
  const ail = state.rollInput * 9;
  shape(ctx, [[-210, 22], [-120, 18], [-120, 18 + 7 - ail], [-210, 22 + 7 - ail]], '#22304e');
  shape(ctx, [[210, 22], [120, 18], [120, 18 + 7 + ail], [210, 22 + 7 + ail]], '#22304e');
  // Engines: nacelles, intakes, spinning prop blur discs.
  for (const ex of [-118, 118]) {
    const dead = state.engineOut && ex > 0;
    shape(ctx, [[ex - 21, -22], [ex + 21, -22], [ex + 17, 30], [ex - 17, 30]], '#33456e');
    ctx.fillStyle = '#46587f'; ctx.beginPath(); ctx.ellipse(ex, -22, 21, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#0c1220'; ctx.beginPath(); ctx.ellipse(ex, -22, 13, 5.5, 0, 0, 6.29); ctx.fill();
    if (!dead && state.throttle > 0.03) {
      ctx.fillStyle = 'rgba(200,214,240,0.13)';
      ctx.beginPath(); ctx.ellipse(ex, -26, 52, 15, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(220,232,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(ex, -26, 52, 15, 0, 0, 6.29); ctx.stroke();
      const pa = t * 40 + ex;
      ctx.strokeStyle = 'rgba(235,242,255,0.55)'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex - Math.cos(pa) * 50, -26 - Math.sin(pa) * 14);
      ctx.lineTo(ex + Math.cos(pa) * 50, -26 + Math.sin(pa) * 14); ctx.stroke();
    } else if (dead) {
      ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(ex, -26); ctx.lineTo(ex + 16, -74); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex, -26); ctx.lineTo(ex - 34, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex, -26); ctx.lineTo(ex + 20, 14); ctx.stroke();
      // Smoke trail from the dead engine.
      ctx.fillStyle = 'rgba(160,168,185,0.35)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.arc(ex + Math.sin(t * 3 + i) * 8, 40 + i * 22, 7 + i * 4, 0, 6.29); ctx.fill();
      }
    }
    ctx.fillStyle = '#e8732a'; ctx.beginPath(); ctx.arc(ex, -26, 6, 0, 6.29); ctx.fill();
  }
  // Fuselage: tapered body, cheatline, lit cabin windows, cargo door.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#31456e'); body.addColorStop(0.5, '#5a719e'); body.addColorStop(1, '#2a3a5e');
  shape(ctx, [[-30, -118], [30, -118], [44, -40], [42, 58], [26, 104], [-26, 104], [-42, 58], [-44, -40]], body);
  shape(ctx, [[-43, 6], [43, 6], [42, 26], [-42, 26]], '#e8732a');
  ctx.fillStyle = '#ffe2a8';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(-36, -64 + i * 15, 3.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(36, -64 + i * 15, 3.4, 0, 6.29); ctx.fill();
  }
  // Cockpit windows.
  shape(ctx, [[-26, -118], [26, -118], [20, -96], [-20, -96]], '#bfe0ff');
  ctx.strokeStyle = '#22304e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(0, -96); ctx.stroke();
  // Cargo door (opens for the drop).
  if (state.cargoDoor > 0.05) {
    const open = state.cargoDoor * 34;
    shape(ctx, [[-24, 62], [24, 62], [24 + open, 100], [-24 - open, 100]], '#1c2947');
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(-13, 70 + state.cargoDoor * 10, 26, 20);
    ctx.strokeStyle = '#7a4a16'; ctx.lineWidth = 2; ctx.strokeRect(-13, 70 + state.cargoDoor * 10, 26, 20);
  } else {
    ctx.strokeStyle = 'rgba(20,30,52,0.8)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(-24, 62, 48, 38);
  }
  // Tail: fin with stripe, stabilisers, rudder deflection.
  shape(ctx, [[-118, 92], [-24, 78], [24, 78], [118, 92], [112, 108], [-112, 108]], '#2b3a5c');
  shape(ctx, [[-13, 96], [13, 96], [9, 8], [-9, 8]], '#3a4f7c');
  shape(ctx, [[-13, 96], [13, 96], [11, 52], [-11, 52]], '#e8732a');
  const rud = state.rollInput * 7;
  shape(ctx, [[-9, 96], [9, 96], [9 + rud, 66], [-9 + rud, 66]], '#2e4066');
  // Gear.
  if (state.gear > 0.05) {
    ctx.strokeStyle = '#aebdd8'; ctx.lineWidth = 5;
    for (const gx of [-58, 58, 0]) {
      const gy = gx === 0 ? -58 : 18;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + 34 * state.gear); ctx.stroke();
      ctx.fillStyle = '#10151f';
      ctx.beginPath(); ctx.arc(gx, gy + 40 * state.gear, 10, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#5a6a8a';
      ctx.beginPath(); ctx.arc(gx, gy + 40 * state.gear, 4, 0, 6.29); ctx.fill();
    }
  }
  // Landing light cone.
  if (state.gear > 0.5) {
    const g = ctx.createLinearGradient(0, -90, 0, -230);
    g.addColorStop(0, 'rgba(255,244,200,0.16)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-16, -92); ctx.lineTo(16, -92); ctx.lineTo(84, -230); ctx.lineTo(-84, -230);
    ctx.closePath(); ctx.fill();
  }
  // Nav lights: red left, green right, white strobe.
  const blink = Math.sin(t * 4.2) > 0.55;
  ctx.fillStyle = '#ff3344'; ctx.beginPath(); ctx.arc(-266, 16, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2aff7a'; ctx.beginPath(); ctx.arc(266, 16, 6, 0, 6.29); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 104, 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-266, 16, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(266, 16, 4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawCockpit(ctx, w, h, state, t) {
  // Glareshield + panel with lit round gauges; windscreen pillars frame the view.
  const panelY = h * 0.70;
  ctx.fillStyle = '#131a2a';
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, panelY + 30);
  ctx.quadraticCurveTo(w / 2, panelY - 46, w, panelY + 30);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0b101d';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.10, 0); ctx.lineTo(w * 0.20, panelY); ctx.lineTo(0, panelY + 40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.90, 0); ctx.lineTo(w * 0.80, panelY); ctx.lineTo(w, panelY + 40); ctx.closePath(); ctx.fill();
  ctx.fillRect(w * 0.485, 0, w * 0.03, panelY - 60);
  const gauges = [
    ['ALT', state.y * 3.28 / 100, 0, 40, 'x100ft'],
    ['SPD', state.speed, 0, 220, 'kt'],
    ['HDG', ((state.heading * 180 / Math.PI) % 360 + 360) % 360 / 10, 0, 36, 'x10'],
    ['VSI', state.vy * 10, -20, 20, ''],
    ['FUEL', state.fuel, 0, 100, '%'],
    ['RPM', state.throttle * 100, 0, 100, '%'],
  ];
  gauges.forEach((g, i) => {
    const gx = w * (0.24 + i * 0.105), gy = panelY + h * 0.105, r = Math.min(w, h) * 0.052;
    ctx.fillStyle = '#05080f'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.5; ctx.stroke();
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * 0.75 + k / 10 * Math.PI * 1.5;
      ctx.strokeStyle = 'rgba(255,220,160,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * r * 0.78, gy + Math.sin(a) * r * 0.78);
      ctx.lineTo(gx + Math.cos(a) * r * 0.92, gy + Math.sin(a) * r * 0.92); ctx.stroke();
    }
    const frac = Math.max(0, Math.min(1, (g[1] - g[2]) / (g[3] - g[2])));
    const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ff5533'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * r * 0.8, gy + Math.sin(a) * r * 0.8); ctx.stroke();
    ctx.fillStyle = '#ffe2a8'; ctx.font = `bold ${Math.max(11, r * 0.34)}px system-ui`;
    ctx.textAlign = 'center'; ctx.fillText(g[0], gx, gy + r * 0.52);
  });
  // Yoke.
  ctx.strokeStyle = '#2a3550'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(w / 2, panelY + h * 0.24, Math.min(w, h) * 0.085, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  if (state.engineOut && Math.sin(t * 5) > 0) {
    ctx.fillStyle = '#ff3344'; ctx.font = `bold ${h * 0.026}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('⚠ ENGINE 2 OUT', w / 2, panelY - 8);
  }
}
