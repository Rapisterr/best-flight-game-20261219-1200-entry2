// The four sorties of the long haul. Each has a different goal and a setup that
// turns fuel, ice or damage into a decision. main.js checks completion.
import { RUNWAY, SHIP, ALT_STRIP } from './city.js';

export const MISSIONS = [
  {
    id: 'approach',
    title: 'SORTIE 1 · ILS APPROACH IN FOG',
    brief: 'Ride the approach lights down: gear down (G), flaps (F), land on the main runway under 95 kt.',
    setup: { x: 0, y: 300, z: 650, heading: 0, speed: 128, throttle: 0.42, fuel: 78, fog: 0.75, gear: 0 },
    target: { x: RUNWAY.x, y: 0, z: RUNWAY.z0 + 220, label: 'RUNWAY 36' },
  },
  {
    id: 'drop',
    title: 'SORTIE 2 · CARGO DROP TO THE SHIP',
    brief: 'Slow to under 110 kt over the lit deck ring and press SPACE to drop the crate.',
    setup: { x: -250, y: 260, z: 3900, heading: -0.32, speed: 132, throttle: 0.5, fuel: 62, fog: 0.3, gear: 0 },
    target: { x: SHIP.x, y: 17, z: SHIP.z, label: 'MV KESTREL' },
  },
  {
    id: 'engineout',
    title: 'SORTIE 3 · ENGINE-OUT GLIDE',
    brief: 'Engine 2 just quit. Feather it, hold best-glide speed (~105 kt) and reach the alternate strip.',
    setup: { x: -500, y: 520, z: 5200, heading: -0.42, speed: 140, throttle: 0.85, fuel: 44, fog: 0.25, gear: 0, engineOut: true },
    target: { x: ALT_STRIP.x, y: 0, z: ALT_STRIP.z0 + 180, label: 'ALT STRIP' },
  },
  {
    id: 'divert',
    title: 'SORTIE 4 · LOW-FUEL DIVERT AT DAWN',
    brief: 'Fuel is critical and ice is building in the cloud band. Descend out of the ice and land anywhere lit.',
    setup: { x: 900, y: 640, z: 4600, heading: -0.85, speed: 150, throttle: 0.55, fuel: 16, fog: 0.45, gear: 0, icing: true },
    target: { x: RUNWAY.x, y: 0, z: RUNWAY.z0 + 220, label: 'RUNWAY 36' },
  },
];

export function landingScore(state, strip) {
  const onStrip = Math.abs(state.x - strip.x) < strip.half && state.z > strip.z0 - 60 && state.z < strip.z1;
  if (!onStrip) return null;
  const sink = -state.vy;
  const centre = 1 - Math.abs(state.x - strip.x) / strip.half;
  let score = 400 + Math.round(centre * 300);
  if (sink < 1.6) score += 300; else if (sink < 3) score += 160; else if (sink < 4.5) score += 40;
  if (state.speed < 78) score += 150; else if (state.speed < 95) score += 70;
  return { score, sink };
}
