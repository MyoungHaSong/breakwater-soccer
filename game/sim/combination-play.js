import { FIELD } from './field.js';
import { clamp, distance } from './math.js';
import { attackDirection } from '../rules/ends.js';

export function createCombination() {
  return { players: [], passes: 0, until: 0 };
}

export function clearCombinationPlay(match) {
  match.combinations = [createCombination(), createCombination()];
  for (const player of match.players) player.oneTwo = null;
}

export function completeCombinationPass(match, passer, receiver) {
  if (passer.team !== receiver.team || passer.id === receiver.id) return;
  let move = match.combinations[receiver.team];
  if (move.until < match.elapsed) move = match.combinations[receiver.team] = createCombination();
  for (const player of [passer, receiver]) if (!move.players.includes(player.id)) move.players.push(player.id);
  move.passes++;
  move.until = match.elapsed + 6;
}

export function combinationShotBonus(match, team) {
  const move = match.combinations[team];
  return move.until >= match.elapsed ? Math.min(3, Math.max(0, move.players.length - 1)) * .06 : 0;
}

export function recordCarriedBallPath(ball, player) {
  const path = ball.carryPath;
  const last = path.at(-1);
  if (!last || distance(last, player) >= 10) {
    path.push({ x: player.x, y: player.y });
    if (path.length > 96) path.shift();
  }
}

export function startGiveAndGoRun(match, passer, receiver) {
  if (passer.keeper) return;
  const dir = attackDirection(match, passer.team);
  const side = receiver.y >= passer.y ? -1 : 1;
  passer.oneTwo = {
    x: clamp(passer.x + dir * 115, FIELD.left + 40, FIELD.right - 40),
    y: clamp(passer.y + side * 48, FIELD.top + 40, FIELD.bottom - 40),
    until: match.elapsed + 2.4, receiver: receiver.id
  };
}

export function giveAndGoTarget(match, player) {
  const run = player.oneTwo;
  const owner = match.players[match.ball.owner];
  const team = owner?.team ?? match.ball.passTeam;
  if (!run || run.until <= match.elapsed || player.stamina < .18 || owner?.id === player.id
      || team !== player.team || distance(player, run) < 9) return null;
  return run;
}
