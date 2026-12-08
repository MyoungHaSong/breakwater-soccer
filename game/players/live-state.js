import { distance } from '../sim/math.js';

export function playerState(p, match) {
  if (p.stamina < .35) return `TIRED ${Math.round(p.stamina * 100)}%`;
  if (p.keeper) return p.dive > 0 ? 'DIVING' : 'GUARDING';
  if (match.ball.owner === p.id) return match.charge > 0 && p.id === match.active ? 'WINDING UP' : 'ON THE BALL';
  if (p.runTo) return 'MAKING RUN';
  const owner = match.players[match.ball.owner];
  if (owner && owner.team !== p.team && distance(p, owner) < 80) return `PRESS #${owner.number}`;
  if (owner?.team === p.team) return p.slot === 1 ? 'COVERING' : 'SUPPORT RUN';
  if (!owner && match.ball.lastPlayer === p.id) return match.ball.z > 1 ? 'SHOT AWAY' : 'PASS & MOVE';
  if (!owner && match.ball.lastTouch === p.team) return Math.hypot(p.vx, p.vy) > 5 ? 'MAKING RUN' : 'SUPPORT';
  const mark = match.players.filter(q => q.team !== p.team && !q.keeper)
    .sort((a, b) => distance(p, a) - distance(p, b))[0];
  return `MARK #${mark.number}`;
}
