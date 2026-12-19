// Night Freight: The Long Haul — flight model, mission flow and render loop.
// A twin-engine freighter flies four night sorties over a lit coastal city:
// foggy ILS approach, cargo drop to a ship, engine-out glide, low-fuel divert
// through an icing band. Throttle/turn discipline, fuel, ice and hull damage
// decide whether the freight — and the plane — make dawn.
import { drawSky } from './sky.js';
import { drawWorld, RUNWAY, SHIP, ALT_STRIP } from './city.js';
import { drawAircraft, drawCockpit } from './aircraft.js';
import { drawHUD, drawTitle, drawEnd } from './instruments.js';
import { MISSIONS, landingScore } from './missions.js';
import { drawFog, updateWeather } from './weather.js';
import { initControls, readFlightInput, actions, mouse } from './controls.js';
import { initAudio, updateAudio, beep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();
initControls(canvas);
addEventListener('keydown', initAudio);
canvas.addEventListener('pointerdown', initAudio);

const state = {
  mode: 'title', // title | flying | done
  x: 0, y: 300, z: 650, heading: 0, pitch: 0.02, roll: 0, rollInput: 0,
  speed: 128, vy: 0, throttle: 0.42, fuel: 78, damage: 0, ice: 0, fog: 0.6, gust: 0,
  gear: 0, gearTarget: 0, flaps: 0, engineOut: false, cargoDoor: 0, cargo: true,
  score: 0, missionIndex: 0, message: '', messageUntil: 0, stall: false,
  cockpit: false, lookX: 0, lookY: 0, endReason: '', won: false, grounded: false,
};
let crate = null; // falling cargo {x,y,z,vy}

function say(msg, t, dur = 4) { state.message = msg; state.messageUntil = t + dur; statusEl.textContent = msg; }

function startMission(i, t) {
  const m = MISSIONS[i], s = m.setup;
  Object.assign(state, {
    missionIndex: i, x: s.x, y: s.y, z: s.z, heading: s.heading, speed: s.speed,
    throttle: s.throttle, fuel: s.fuel, fog: s.fog, gear: s.gear, gearTarget: s.gear,
    pitch: 0.01, roll: 0, vy: 0, flaps: 0, ice: 0, engineOut: !!s.engineOut,
    cargo: true, cargoDoor: 0, grounded: false, mode: 'flying',
  });
  crate = null;
  if (s.engineOut) { say('⚠ ENGINE 2 HAS QUIT — glide to the alternate strip!', t, 5); beep(520, 0.3, 0.09); }
  statusEl.textContent = m.title;
}

function finish(won, reason) {
  state.mode = 'done'; state.won = won; state.endReason = reason;
  statusEl.textContent = reason;
  beep(won ? 990 : 220, 0.5, 0.09);
}

function nextMission(t) {
  if (state.missionIndex + 1 < MISSIONS.length) startMission(state.missionIndex + 1, t);
  else finish(true, 'All four sorties flown. The freight is in before dawn.');
}

// Perspective projection: camera trails the plane, looking along its heading.
function project(wx, wy, wz) {
  const dx = wx - state.x, dz = wz - state.z;
  const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
  const fwd = dx * sin + dz * cos;
  const right = dx * cos - dz * sin;
  if (fwd < 8) return null;
  const focal = H * 1.05;
  const camY = state.y + 14;
  const sx = W / 2 + (right / fwd) * focal + state.lookX * W * 0.12;
  const sy = H * 0.54 - ((wy - camY) / fwd) * focal + state.pitch * H * 0.55 + state.lookY * H * 0.1;
  return [sx, sy, fwd];
}

function step(dt, t) {
  while (actions.length) {
    const a = actions.shift();
    if (a === 'enter') {
      if (state.mode === 'title') { state.score = 0; state.damage = 0; startMission(0, t); }
      else if (state.mode === 'done') { state.mode = 'title'; }
    }
    if (state.mode !== 'flying') continue;
    if (a === 'gear') { state.gearTarget = state.gearTarget > 0.5 ? 0 : 1; say(state.gearTarget ? 'Gear coming down…' : 'Gear up', t, 2); }
    if (a === 'flaps') { state.flaps = state.flaps >= 1 ? 0 : state.flaps + 0.5; say('Flaps ' + Math.round(state.flaps * 30) + '°', t, 2); }
    if (a === 'camera') state.cockpit = !state.cockpit;
    if (a === 'restart') { state.damage = Math.min(state.damage, 40); startMission(state.missionIndex, t); }
    if (a === 'drop' && MISSIONS[state.missionIndex].id === 'drop' && state.cargo && !state.grounded) {
      state.cargo = false; state.cargoDoor = 1;
      crate = { x: state.x, y: state.y - 6, z: state.z, vy: 0, vx: Math.sin(state.heading) * state.speed * 0.42, vz: Math.cos(state.heading) * state.speed * 0.42 };
      say('Cargo away!', t, 2.5); beep(660, 0.15);
    }
  }
  if (state.mode !== 'flying') return;
  const mission = MISSIONS[state.missionIndex];
  const input = readFlightInput();
  state.rollInput = input.roll;
  // Controls answer at every speed, but ice dulls them and high speed stiffens them.
  const authority = (1 - state.ice * 0.55) * Math.min(1.25, Math.max(0.45, state.speed / 110));
  state.roll += (input.roll * 0.85 - state.roll) * Math.min(1, dt * 3.2 * authority);
  state.pitch += (input.pitch * 0.30 - state.pitch) * Math.min(1, dt * 2.4 * authority);
  if (!input.pitch) state.pitch *= 1 - dt * 0.35; // gentle pitch stability
  state.throttle = Math.max(0, Math.min(1, state.throttle + input.throttle * dt * 0.55 + mouse.wheel));
  mouse.wheel = 0;
  state.lookX = Math.max(-1, Math.min(1, state.lookX + mouse.dx)); mouse.dx = 0;
  state.lookY = Math.max(-1, Math.min(1, state.lookY + mouse.dy)); mouse.dy = 0;
  state.lookX *= 1 - dt * 0.5; state.lookY *= 1 - dt * 0.5;
  state.gear += Math.sign(state.gearTarget - state.gear) * Math.min(Math.abs(state.gearTarget - state.gear), dt * 0.55);
  state.cargoDoor = Math.max(0, state.cargoDoor - dt * 0.25);

  updateWeather(state, mission, dt, t);
  // Energy: thrust vs drag (gear/flaps/ice/damage all cost), climb trades speed.
  const maxThrust = state.engineOut ? 52 : 118;
  const drag = 26 + state.gear * 13 + state.flaps * 11 + state.ice * 16 + state.damage * 0.12
    + Math.abs(state.roll) * 14 + Math.max(0, state.speed - 150) * 0.55;
  const accel = (state.throttle * maxThrust - drag) * 0.16 - state.pitch * 26;
  state.speed = Math.max(0, Math.min(235, state.speed + accel * dt));
  const stallSpeed = 62 - state.flaps * 13 + state.ice * 22;
  state.stall = state.speed < stallSpeed && !state.grounded;
  // Turn rate from bank; asymmetric thrust yaws the plane when an engine is out.
  state.heading += Math.tan(state.roll) * (state.speed * 0.514) / Math.max(60, state.speed) * dt * 0.62;
  if (state.engineOut) state.heading -= dt * 0.012 * state.throttle;
  state.heading += state.gust * dt * 0.004;
  const lift = Math.max(0, (state.speed - stallSpeed) / 60);
  state.vy = state.pitch * state.speed * 0.30 * Math.min(1, lift)
    - (state.stall ? 7.5 : 0) - state.ice * 1.6 + state.gust * 0.55;
  if (state.grounded) state.vy = 0;
  const ms = state.speed * 0.514;
  state.x += Math.sin(state.heading) * ms * dt;
  state.z += Math.cos(state.heading) * ms * dt;
  state.y += state.vy * dt;
  // Fuel burn: full throttle is thirsty; one engine sips.
  if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - dt * (0.10 + state.throttle * 0.42) * (state.engineOut ? 0.62 : 1));
  if (state.fuel <= 0 && state.throttle > 0) { state.throttle = 0; say('⛽ TANKS DRY — you are a glider now!', t, 5); beep(440, 0.4, 0.09); }

  // Falling crate.
  if (crate) {
    crate.vy -= 9.8 * dt * 2.2;
    crate.x += crate.vx * dt; crate.z += crate.vz * dt; crate.y += crate.vy * dt;
    crate.vx *= 1 - dt * 0.25; crate.vz *= 1 - dt * 0.25; // parachute drag
    if (crate.y <= 18) {
      const d = Math.hypot(crate.x - SHIP.x, crate.z - SHIP.z);
      if (d < 70) {
        const pts = 500 + Math.round((1 - d / 70) * 500) + (state.speed < 110 ? 150 : 0);
        state.score += pts;
        say(`🎯 Crate on deck, ${Math.round(d)} m from centre! +${pts}`, t, 5); beep(990, 0.25);
        crate = null; setTimeout(() => { if (state.mode === 'flying') nextMission(t); }, 1600);
      } else {
        say(`🌊 Crate splashed ${Math.round(d)} m from the ship. Press R to retry the drop.`, t, 6);
        state.cargo = true; crate = null; // spare crate aboard
      }
    }
  }

  // Ground contact: runway landing, rough landing, or crash.
  if (state.y <= 3 && !state.grounded) {
    state.y = 3;
    const strips = [RUNWAY, ALT_STRIP];
    let landed = null;
    for (const s of strips) { const r = landingScore(state, s); if (r) landed = { ...r, strip: s }; }
    const sink = -state.vy, bank = Math.abs(state.roll);
    if (state.gear < 0.7) {
      state.damage += 45; state.grounded = true;
      say('🛬 Belly landing! Gear was not down — hull badly bent.', t, 6);
      if (state.damage >= 100) return finish(false, 'The belly landing tore the freighter apart.');
      state.score += 120; setTimeout(() => { if (state.mode === 'flying') nextMission(t); }, 2200);
    } else if (sink > 6.5 || bank > 0.55 || state.speed > 150) {
      return finish(false, sink > 6.5 ? 'You drove it into the ground at ' + Math.round(sink * 197) + ' ft/min.'
        : bank > 0.55 ? 'A wingtip caught and cartwheeled the freighter.' : 'Too fast — you ran out of runway and city.');
    } else if (landed) {
      state.grounded = true;
      const wantAlt = mission.id === 'engineout';
      const rightStrip = wantAlt ? landed.strip === ALT_STRIP : true;
      const pts = landed.score + (rightStrip ? 250 : 0) + Math.round(state.fuel * 2);
      state.score += pts;
      say(`🛬 Touchdown ${Math.round(sink * 197)} ft/min — ${sink < 1.6 ? 'greased it!' : sink < 3 ? 'firm but fine.' : 'heavy!'} +${pts}`, t, 6);
      if (sink > 4.5) state.damage += 18;
      beep(740, 0.3);
      setTimeout(() => { if (state.mode === 'flying') nextMission(t); }, 2400);
    } else if (state.x < -300) {
      return finish(false, 'Ditched in the bay. The lighthouse keeper saw the splash.');
    } else {
      state.damage += 30; state.grounded = true;
      say('🏙️ Forced landing in the city streets — rough, but you walked away.', t, 6);
      if (state.damage >= 100) return finish(false, 'The city landing was one too many for the hull.');
      state.score += 150; setTimeout(() => { if (state.mode === 'flying') nextMission(t); }, 2400);
    }
  }
  if (state.grounded) {
    state.speed = Math.max(0, state.speed - dt * (input.brake ? 26 : 9));
    state.pitch *= 1 - dt * 3; state.roll *= 1 - dt * 3;
  }
  if (state.y > 1600) state.y = 1600;
  if (Math.abs(state.x) > 6000 || state.z < -1500 || state.z > 11000) {
    say('🧭 Off the chart — turn back toward the lights.', t, 3);
    state.heading += dt * 0.25;
  }
  updateAudio(state);
}

function drawCrate(t) {
  if (!crate) return;
  const p = project(crate.x, crate.y, crate.z);
  if (!p) return;
  ctx.fillStyle = '#ffb347'; ctx.fillRect(p[0] - 9, p[1] - 7, 18, 14);
  ctx.strokeStyle = '#7a4a16'; ctx.lineWidth = 2; ctx.strokeRect(p[0] - 9, p[1] - 7, 18, 14);
  ctx.strokeStyle = 'rgba(255,240,210,0.9)';
  ctx.beginPath(); ctx.arc(p[0], p[1] - 16, 17, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p[0] - 17, p[1] - 16); ctx.lineTo(p[0] - 8, p[1] - 7);
  ctx.moveTo(p[0] + 17, p[1] - 16); ctx.lineTo(p[0] + 8, p[1] - 7); ctx.stroke();
}

function render(t) {
  drawSky(ctx, W, H, state, t);
  drawWorld(ctx, W, H, state, project, t);
  drawCrate(t);
  if (state.cockpit && state.mode === 'flying') drawCockpit(ctx, W, H, state, t);
  else drawAircraft(ctx, W, H, state, t);
  drawFog(ctx, W, H, state, t);
  if (state.mode === 'flying') drawHUD(ctx, W, H, state, MISSIONS[state.missionIndex], project, t);
  else if (state.mode === 'title') { drawHUD(ctx, W, H, state, MISSIONS[0], project, t); drawTitle(ctx, W, H, t); }
  else { drawHUD(ctx, W, H, state, null, project, t); drawEnd(ctx, W, H, state, state.won); }
}

// Screenshot staging (?shot=cover|approach|drop|engineout): deterministic poses
// of the real game so the cover shows the chase view, runway lights ahead,
// city and bay, and the full HUD.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const poses = {
    cover: { mission: 0, x: 10, y: 175, z: 2080, heading: 0.015, pitch: -0.015, roll: -0.10, speed: 124, throttle: 0.46, fuel: 74, gear: 1, gearTarget: 1, flaps: 0.5, fog: 0.42, score: 0 },
    approach: { mission: 0, x: -45, y: 92, z: 2560, heading: 0.05, pitch: -0.06, roll: 0.14, speed: 96, throttle: 0.34, fuel: 71, gear: 1, gearTarget: 1, flaps: 1, fog: 0.62, score: 0 },
    drop: { mission: 1, x: -705, y: 128, z: 4580, heading: -0.10, pitch: -0.03, roll: -0.18, speed: 104, throttle: 0.44, fuel: 58, gear: 0, gearTarget: 0, flaps: 0.5, fog: 0.22, score: 1150 },
    engineout: { mission: 2, x: -1120, y: 295, z: 6550, heading: -0.30, pitch: -0.045, roll: 0.16, speed: 107, throttle: 0.92, fuel: 39, gear: 0, gearTarget: 0, flaps: 0, fog: 0.2, score: 2300, engineOut: true },
  };
  const pose = poses[shot] || poses.cover;
  Object.assign(state, pose, { mode: 'flying', missionIndex: pose.mission, vy: -2.4, cargoDoor: shot === 'drop' ? 0.9 : 0 });
  if (shot === 'drop') crate = { x: -845, y: 82, z: 4980, vy: -8, vx: 0, vz: 0 };
  render(7.3);
  document.title = 'shot-ready';
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt, now / 1000);
    render(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
