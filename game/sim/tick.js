import { resetKickoff } from './reset-kickoff.js';
import { passBall } from './passing.js';
import { shootBall } from './shooting.js';
import { recoverOrSaveBall } from './reception.js';
import { pressAndTackle } from './tackle.js';
import { scoreGoal } from './goal.js';
import { clamp, distance } from './math.js';
import { movePlayer } from '../players/movement.js';
import { separatePlayers } from './collisions.js';
import { advanceBall } from './ball-flight.js';
import { moveTeamAI } from '../ai/team-shape.js';
import { chooseAIAction } from '../ai/decisions.js';
import { recordFrame } from '../fx/replay-record.js';
import { crossedBoundary, boundaryDecision } from '../rules/boundary.js';
import { beginRestart, stepRestart } from '../rules/restarts.js';
import { advanceMatchClock } from '../rules/halves.js';
import { recordCarriedBallPath } from './combination-play.js';

export function stepMatch(match, input, dt) {
  if (match.mode !== 'playing') return;
  dt = clamp(dt, 0, 1 / 30);
  match.elapsed += dt;
  for (const link of match.links) link.life -= dt;
  match.links = match.links.filter(link => link.life > 0);
  match.messageTime = Math.max(0, match.messageTime - dt);
  for (const e of match.effects) { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 120 * dt; e.life -= dt; }
  match.effects = match.effects.filter(e => e.life > 0);
  if (match.freeze > 0) {
    match.freeze -= dt;
    if (match.freeze <= 0) resetKickoff(match, match.restartTeam);
    return;
  }
  if (match.restart) { stepRestart(match, input, dt); return; }
  if (advanceMatchClock(match, dt)) return;
  const active = match.players[match.active];
  match.press = Boolean(input.press);
  const run = active.runTo;
  if (run && match.ball.owner < 0 && !input.x && !input.y) {
    movePlayer(active, run.x - active.x, run.y - active.y, true, dt);
    run.remaining -= dt;
    if (run.remaining <= 0 || distance(active, run) < 8) active.runTo = null;
  } else {
    active.runTo = null;
    movePlayer(active, input.x ?? 0, input.y ?? 0, input.sprint, dt);
  }
  moveTeamAI(match, dt);
  separatePlayers(match.players);
  const action = chooseAIAction(match, dt);
  if (action?.kind === 'pass') passBall(match, action.player, action.receiver, action.through);
  if (action?.kind === 'shot') shootBall(match, .6, action.target, action.player, action.style);
  pressAndTackle(match, input, dt);
  if (match.restart) return;
  if (input.shooting && match.ball.owner === match.active) match.charge = Math.min(1, match.charge + dt * 1.25);
  const b = match.ball;
  const before = { x: b.x, y: b.y, z: b.z };
  if (b.owner >= 0) {
    const p = match.players[b.owner];
    recordCarriedBallPath(b, p);
    match.possession[p.team] += dt;
    b.x = p.x + p.faceX * 17; b.y = p.y + p.faceY * 17;
    b.z = Math.abs(Math.sin(p.stride)) * 1.5; b.vx = 0; b.vy = 0;
    b.spin += Math.hypot(p.vx, p.vy) * dt * .04;
  } else {
    advanceBall(b, dt);
  }
  const crossing = crossedBoundary(before, b);
  if (crossing) {
    const decision = boundaryDecision(match, crossing);
    if (decision.kind === 'GOAL') scoreGoal(match, decision.team);
    else beginRestart(match, decision);
    return;
  }
  recoverOrSaveBall(match);
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 45) b.trail.shift();
  recordFrame(match, dt);
}
