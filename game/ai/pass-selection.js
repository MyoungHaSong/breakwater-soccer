import { distance } from '../sim/math.js';
import { attackDirection } from '../rules/ends.js';

export function bestPassTarget(match, from, aim = null) {
  const direction = attackDirection(match, from.team);
  const candidates = match.players.filter(p => p.team === from.team && p.id !== from.id && !p.keeper);
  let best = null, value = -Infinity;
  for (const p of candidates) {
    const safety = Math.min(...match.players.filter(q => q.team !== p.team).map(q => distance(p, q)));
    const forward = (p.x - from.x) * direction;
    const score = safety * .9 + forward * .35 - distance(p, from) * .18 - (aim ? distance(p, aim) * 1.5 : 0);
    if (score > value) { value = score; best = p; }
  }
  return best;
}
