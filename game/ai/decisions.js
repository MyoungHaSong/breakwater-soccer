import { bestPassTarget } from './pass-selection.js';
import { FIELD } from '../sim/field.js';
import { distance } from '../sim/math.js';
import { attackDirection, attackingGoal } from '../rules/ends.js';

export function chooseAIAction(match, dt) {
  const p = match.players[match.ball.owner];
  if (!p || p.id === match.active || p.cooldown > 0) return null;
  p.think -= dt;
  if (p.think > 0) return null;
  p.think = .45 + match.random() * .5;
  const direction = attackDirection(match, p.team);
  const targetX = attackingGoal(match, p.team) + direction * 20;
  const threat = match.players.some(q => q.team !== p.team && !q.keeper && distance(p, q) < 48);
  if (!p.keeper && Math.abs(targetX - p.x) < 245) {
    const keeper = match.players.find(q => q.team !== p.team && q.keeper);
    const farPost = keeper.y > FIELD.cy ? FIELD.goalTop + 17 : FIELD.goalBottom - 17;
    return { kind: 'shot', player: p, style: match.shape[p.team] === 'wide' && Math.abs(targetX - p.x) > 160 ? 'chip' : 'lift',
      target: { x: targetX, y: farPost + (match.random() - .5) * 18 } };
  }
  if (threat || p.keeper || match.random() < .35) {
    const receiver = bestPassTarget(match, p);
    if (receiver) return { kind: 'pass', player: p, receiver,
      through: match.shape[p.team] === 'press' && (receiver.x - p.x) * direction > 30 };
  }
  return null;
}
