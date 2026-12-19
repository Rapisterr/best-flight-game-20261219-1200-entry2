// Keyboard + mouse input. Keys are tracked as a set; one-shot actions queue up
// for main.js to consume. Mouse drag looks around; the wheel trims throttle.
export const keys = new Set();
export const actions = [];
export const mouse = { down: false, dx: 0, dy: 0, wheel: 0 };

export function initControls(canvas) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyG') actions.push('gear');
      if (e.code === 'KeyF') actions.push('flaps');
      if (e.code === 'KeyC') actions.push('camera');
      if (e.code === 'KeyR') actions.push('restart');
      if (e.code === 'Enter') actions.push('enter');
      if (e.code === 'Space') actions.push('drop');
    }
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('pointerup', () => { mouse.down = false; });
  addEventListener('pointermove', (e) => {
    if (!mouse.down) return;
    mouse.dx += (e.clientX - mouse.x) * 0.004;
    mouse.dy += (e.clientY - mouse.y) * 0.003;
    mouse.x = e.clientX; mouse.y = e.clientY;
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); mouse.wheel += -Math.sign(e.deltaY) * 0.05; }, { passive: false });
}

export function readFlightInput() {
  const pitch = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
  const roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  const throttle = (keys.has('KeyW') || keys.has('ShiftLeft') ? 1 : 0) - (keys.has('KeyS') || keys.has('ControlLeft') ? 1 : 0);
  return { pitch, roll, throttle, brake: keys.has('Space') };
}
