import { resetKickoff } from '../sim/reset-kickoff.js';
import { announce } from '../ui/commentary.js';

export function advanceMatchClock(match, dt) {
  const boundary = match.half === 1 ? 45 : 0;
  match.time = Math.max(boundary, match.time - dt);
  if (match.time > boundary) return false;
  match.charge = 0; match.press = false;
  match.mode = match.half === 1 ? 'halftime' : 'ended';
  match.events.push('whistle');
  return true;
}

export function resumeSecondHalf(match) {
  if (match.mode !== 'halftime') return false;
  match.half = 2;
  for (const p of match.players) {
    p.homeX = 960 - p.homeX;
    p.stamina = Math.min(1, p.stamina + .25);
    p.vx = 0; p.vy = 0; p.challenge = 0; p.dive = 0; p.readY = 325;
  }
  resetKickoff(match, 1);
  match.mode = 'playing';
  announce(match, 'SECOND HALF · ENDS SWITCHED · ATTACK LEFT ←', 4);
  return true;
}
