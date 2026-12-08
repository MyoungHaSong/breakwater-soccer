import { distance } from '../sim/math.js';

export function switchPlayer(match) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.restart) return;
  const owner = match.players[match.ball.owner];
  if (owner?.team === 0 && !owner.keeper) { match.active = owner.id; return; }
  const nearest = match.players.filter(p => p.team === 0 && !p.keeper)
    .sort((a, b) => distance(a, match.ball) - distance(b, match.ball))[0];
  match.active = nearest.id;
}
