import { FIELD } from '../sim/field.js';
import { attackDirection } from './ends.js';

// Resolve the first line crossed, not whichever axis happens to be tested first.
export function crossedBoundary(before, ball) {
  const crossings = [];
  for (const [axis, line, sign, side] of [
    ['x', FIELD.left, -1, 'left'], ['x', FIELD.right, 1, 'right'],
    ['y', FIELD.top, -1, 'top'], ['y', FIELD.bottom, 1, 'bottom']
  ]) {
    if ((ball[axis] - line) * sign <= 0) continue;
    const delta = ball[axis] - before[axis];
    const t = delta ? Math.max(0, Math.min(1, (line - before[axis]) / delta)) : 0;
    crossings.push({ side, t, x: before.x + (ball.x - before.x) * t,
      y: before.y + (ball.y - before.y) * t, z: before.z + (ball.z - before.z) * t });
  }
  return crossings.sort((a, b) => a.t - b.t)[0] ?? null;
}

export function boundaryDecision(match, crossing) {
  const { side, x, y, z } = crossing;
  if (side === 'top' || side === 'bottom') {
    return { kind: 'THROW-IN', team: 1 - match.ball.lastTouch, x, y };
  }
  const attack = attackDirection(match, 0) === (side === 'right' ? 1 : -1) ? 0 : 1;
  if (y > FIELD.goalTop + 5 && y < FIELD.goalBottom - 5 && z < 42) {
    return { kind: 'GOAL', team: attack };
  }
  const defending = 1 - attack;
  return match.ball.lastTouch === defending
    ? { kind: 'CORNER', team: attack, x, y: y < FIELD.cy ? FIELD.top : FIELD.bottom }
    : { kind: 'GOAL KICK', team: defending, x, y: FIELD.cy };
}
