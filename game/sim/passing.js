import { announce } from '../ui/commentary.js';
import { FIELD } from './field.js';
import { clamp, distance } from './math.js';
import { strikeBall } from './strike.js';
import { bestPassTarget } from '../ai/pass-selection.js';
import { attackDirection } from '../rules/ends.js';
import { startGiveAndGoRun } from './combination-play.js';

export function passBall(match, from = match.players[match.active], receiver = null, through = false) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.restart || match.ball.owner !== from.id) return false;
  receiver ??= bestPassTarget(match, from);
  if (!receiver) return false;
  const direction = attackDirection(match, from.team);
  const travel = distance(from, receiver) / 365;
  const destination = through
    ? { x: clamp(receiver.x + direction * 85, FIELD.left + 20, FIELD.right - 20), y: receiver.y }
    : { x: receiver.x + receiver.vx * travel * .4, y: receiver.y + receiver.vy * travel * .4 };
  const approach = [...match.ball.carryPath, { x: from.x, y: from.y }];
  strikeBall(match.ball, from, destination, through ? 430 : 365, 0);
  match.ball.passApproach = approach;
  match.lastRelease = { player: from.id, at: match.elapsed };
  match.ball.passTeam = from.team;
  match.ball.receiver = receiver.id;
  match.ball.passOrigin = { x: from.x, y: from.y };
  match.ball.passer = from.id;
  match.ball.through = through;
  match.ball.destination = destination;
  startGiveAndGoRun(match, from, receiver);
  if (through) {
    receiver.runTo = { ...destination, remaining: 1.8 };
    match.throughPasses[from.team]++;
  }
  if (from.team === 0) match.active = receiver.id;
  announce(match, `${from.name} → ${receiver.name} · ${through ? 'THROUGH BALL' : 'PASS & MOVE'}`, 1.6);
  match.events.push('pass');
  return true;
}
