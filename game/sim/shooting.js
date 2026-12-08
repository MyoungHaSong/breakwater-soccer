import { announce } from '../ui/commentary.js';
import { FIELD } from './field.js';
import { clamp } from './math.js';
import { strikeBall } from './strike.js';
import { attackDirection, attackingGoal } from '../rules/ends.js';
import { combinationShotBonus, createCombination } from './combination-play.js';

export function shootBall(match, power = .5, target = null, from = match.players[match.active], style = match.shotStyle) {
  if (match.mode !== 'playing' || match.freeze > 0 || match.restart || match.ball.owner !== from.id) return false;
  const goalX = attackingGoal(match, from.team) + attackDirection(match, from.team) * 26;
  const keeper = match.players.find(p => p.keeper && p.team !== from.team);
  target ??= { x: goalX, y: keeper.y >= FIELD.cy ? FIELD.goalTop + 19 : FIELD.goalBottom - 19 };
  const strength = clamp(power, 0, 1);
  const lift = style === 'chip' ? 160 + strength * 35 : 80 + strength * 65;
  const speed = style === 'chip' ? 310 + strength * 100 : 360 + strength * 230;
  const bonus = combinationShotBonus(match, from.team);
  const contributors = bonus > 0 ? match.combinations[from.team].players.length : 1;
  const carryPath = [...match.ball.carryPath, { x: from.x, y: from.y }];
  strikeBall(match.ball, from, target, speed * (1 + bonus), lift * (1 + bonus / 2));
  match.ball.shot = { bonus, contributors, speed: speed * (1 + bonus), style, carryPath };
  match.combinations[from.team] = createCombination();
  match.lastRelease = { player: from.id, at: match.elapsed };
  match.ball.curve = style === 'curl' ? (target.y >= from.y ? -1 : 1) * .55 : 0;
  match.ball.shotStyle = style;
  match.ball.passTeam = null;
  match.shots[from.team]++;
  match.charge = 0;
  announce(match, `${from.name}: “HAVE IT!” · ${style.toUpperCase()} · ${match.chain} PASS MOVE`, 1.6);
  match.events.push('shot');
  return true;
}
