// Weather: fog banks, an icing cloud band, and gusts that push the freighter around.
export function drawFog(ctx, w, h, state, t) {
  if (state.fog <= 0.02) return;
  const g = ctx.createLinearGradient(0, h * 0.3, 0, h);
  g.addColorStop(0, 'rgba(140,160,200,0)');
  g.addColorStop(0.55, `rgba(140,160,200,${state.fog * 0.34})`);
  g.addColorStop(1, `rgba(120,142,185,${state.fog * 0.5})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = `rgba(170,188,220,${state.fog * 0.16})`;
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 263 + t * (26 + i * 5)) % (w + 480)) - 240;
    const cy = h * (0.42 + (i % 4) * 0.13);
    ctx.beginPath(); ctx.ellipse(cx, cy, 240, 30, 0, 0, 6.29); ctx.fill();
  }
  if (state.ice > 0.04) {
    // Frost creeping in from the windscreen edges.
    const frost = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    frost.addColorStop(0, 'rgba(210,235,255,0)');
    frost.addColorStop(1, `rgba(210,235,255,${state.ice * 0.75})`);
    ctx.fillStyle = frost; ctx.fillRect(0, 0, w, h);
  }
}

export function updateWeather(state, mission, dt, t) {
  // Icing band between 480-760 m on the divert sortie; descend to shed it.
  const inBand = mission && mission.setup.icing && state.y > 480 && state.y < 780;
  state.ice = Math.max(0, Math.min(1, state.ice + (inBand ? dt * 0.045 : -dt * 0.03)));
  // Gusts: stronger in fog, a slow sine plus a sharper chop.
  const gustAmp = 0.25 + state.fog * 0.9;
  state.gust = Math.sin(t * 0.9) * gustAmp + Math.sin(t * 3.7 + 1.3) * gustAmp * 0.35;
  state.fog += (((mission ? mission.setup.fog : 0.3)) - state.fog) * dt * 0.2;
}
