// Controller support (Xbox / PlayStation / generic, standard mapping) for desktop and Steam.
// Feeds the same abstract input as the keyboard, so every mode works with a pad.
const DEAD = 0.28;
const BTN = { 0: 'fire', 1: 'missile', 2: 'boost', 3: 'shield', 4: 'flare', 5: 'special' };
export function pollGamepad(input) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = pads && Array.from(pads).find((g) => g && g.connected);
  const prev = input._pad || (input._pad = { b: [], dirs: new Set(), on: false });
  if (!p) { if (prev.on) { for (const a of prev.dirs) input.held.delete(a); input.held.delete('fire'); prev.dirs.clear(); prev.on = false; } return false; }
  prev.on = true;
  if (!input.enabled) return true;
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
  const dirs = new Set();
  if (ax < -DEAD || b(14)) dirs.add('left'); if (ax > DEAD || b(15)) dirs.add('right');
  if (ay < -DEAD || b(12)) dirs.add('up'); if (ay > DEAD || b(13)) dirs.add('down');
  for (const a of prev.dirs) if (!dirs.has(a)) input.held.delete(a);
  for (const a of dirs) input.held.add(a);
  prev.dirs = dirs;
  const fire = b(0) || b(7);
  if (fire) input.held.add('fire'); else if (prev.b[0] || prev.b[7]) input.held.delete('fire');
  for (const [i, a] of Object.entries(BTN)) if (i !== '0' && b(+i) && !prev.b[i]) input['_' + a] = true;
  if (b(9) && !prev.b[9]) input._pause = true;
  if (b(8) && !prev.b[8]) input._view = true;
  prev.b = p.buttons.map((x) => x.pressed);
  return true;
}
