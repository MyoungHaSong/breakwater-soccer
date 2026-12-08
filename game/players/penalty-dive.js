import { clamp } from '../sim/math.js';

export function divePenalty(match, direction) {
  const s = match.shootout;
  if (match.mode !== 'playing' || s.turn !== 1 || !['aim', 'flight'].includes(s.phase)) return false;
  if (s.committed) return false;
  s.dive = clamp(direction, -1, 1); s.committed = true;
  return true;
}
