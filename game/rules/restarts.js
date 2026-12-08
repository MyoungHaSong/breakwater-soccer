import { announce } from '../ui/commentary.js';
import { passBall } from '../sim/passing.js';
import { shootBall } from '../sim/shooting.js';
import { bestPassTarget } from '../ai/pass-selection.js';
import { placeRestart } from './restart-positions.js';
import { clearCombinationPlay } from '../sim/combination-play.js';

export function beginRestart(match, decision) {
  match.restart = { ...decision, age: 0 };
  match.lastRelease = null;
  clearCombinationPlay(match);
  match.charge = 0; match.chain = 0; match.links = [];
  match.replay.frames = []; match.replay.playback = null;
  match.restartCounts[decision.kind] = (match.restartCounts[decision.kind] ?? 0) + 1;
  placeRestart(match, match.restart);
  announce(match, `${decision.kind} · ${match.clubs[decision.team].name}`, 4);
  match.events.push('whistle');
}

export function takeRestart(match, shot = false, aim = null, power = .5) {
  const restart = match.restart;
  if (!restart || match.mode !== 'playing' || restart.age < 1.2) return false;
  const taker = match.players[restart.taker];
  match.restart = null;
  const canShoot = shot && !['THROW-IN', 'GOAL KICK'].includes(restart.kind);
  const taken = canShoot ? shootBall(match, power, aim, taker)
    : passBall(match, taker, bestPassTarget(match, taker, aim));
  if (!taken) { match.restart = restart; return false; }
  if (restart.kind === 'THROW-IN' || restart.kind === 'CORNER') match.ball.vz = 95;
  // Start at the awarded spot; striking must not move a corner beyond the goal line.
  match.ball.x = restart.x; match.ball.y = restart.y;
  announce(match, `${restart.kind} TAKEN · ${taker.name} #${taker.number}`, 2);
  return true;
}

export function stepRestart(match, input, dt) {
  const restart = match.restart;
  restart.age += dt;
  if (restart.team === 0 && input.shooting) match.charge = Math.min(1, match.charge + dt * 1.25);
  if (restart.team === 1 && restart.age >= 2.1) takeRestart(match, false);
}
