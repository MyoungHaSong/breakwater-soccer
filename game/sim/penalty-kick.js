import { clamp } from './math.js';

export function releasePenalty(match) {
  const s = match.shootout;
  if (match.mode !== 'playing' || s.phase !== 'aim' || s.turn !== 0) return false;
  // Overcharging loses placement. Accurate, powerful shots beat a late reading keeper.
  const power = clamp(s.power, .15, 1);
  const drift = Math.sin(s.age * 5.3) * Math.max(0, power - .82) * 2.8;
  s.shot = { x: s.aim + drift, height: s.height + Math.max(0, power - .9) * 2,
    power, startKeeper: s.keeper };
  s.phase = 'flight'; s.age = 0; s.flight = 0;
  s.dive = clamp(s.shot.x * .6 + (match.random() - .5) * 1.3, -1, 1);
  match.events.push('shot');
  return true;
}
