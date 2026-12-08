import { FIELD } from '../sim/field.js';

export function attackDirection(match, team) {
  return (team === 0 ? 1 : -1) * (match.half === 2 ? -1 : 1);
}

export function attackingGoal(match, team) {
  return attackDirection(match, team) > 0 ? FIELD.right : FIELD.left;
}
