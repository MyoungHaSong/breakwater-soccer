import { FIELD } from '../sim/field.js';
import { clamp, distance } from '../sim/math.js';
import { attackDirection } from './ends.js';

export function placeRestart(match, restart) {
  const dir = attackDirection(match, restart.team);
  const teammates = match.players.filter(p => p.team === restart.team && !p.keeper);
  const taker = restart.kind === 'GOAL KICK'
    ? match.players.find(p => p.team === restart.team && p.keeper)
    : teammates.sort((a, b) => distance(a, restart) - distance(b, restart))[0];
  restart.taker = taker.id;
  restart.x = clamp(restart.x, FIELD.left + 7, FIELD.right - 7);
  restart.y = clamp(restart.y, FIELD.top + 7, FIELD.bottom - 7);
  if (restart.kind === 'GOAL KICK') restart.x = dir > 0 ? 137 : 823;
  let attackingSlot = 0, defendingSlot = 0;
  for (const p of match.players) {
    p.vx = 0; p.vy = 0; p.runTo = null; p.challenge = 0; p.cooldown = .4;
    p.faceX = attackDirection(match, p.team); p.faceY = 0;
    p.assistedBy = null;
    if (p.id === taker.id) { p.x = restart.x; p.y = restart.y; continue; }
    if (p.keeper) { p.x = attackDirection(match, p.team) > 0 ? 119 : 841; p.y = FIELD.cy; continue; }
    if (p.team === restart.team) {
      const slot = attackingSlot++;
      p.x = restart.kind === 'CORNER' ? restart.x - dir * (95 + slot * 65) : restart.x + dir * (95 + slot * 65);
      p.y = restart.kind === 'CORNER' ? FIELD.cy + (slot - 1) * 55 : restart.y + (restart.y < FIELD.cy ? 1 : -1) * (65 + slot * 45);
    } else {
      const slot = defendingSlot++;
      p.x = restart.x + dir * (restart.kind === 'CORNER' ? -55 - slot * 60 : 150 + slot * 45);
      p.y = FIELD.cy + (slot - 1.5) * 60;
      if (restart.kind === 'FREE KICK' && slot < 2) {
        p.x = restart.x + dir * 85;
        p.y = restart.y + (slot === 0 ? -20 : 20);
      }
    }
    p.x = clamp(p.x, FIELD.left + 35, FIELD.right - 35);
    p.y = clamp(p.y, FIELD.top + 30, FIELD.bottom - 30);
  }
  if (restart.team === 0) match.active = taker.id;
  else match.active = match.players.filter(p => p.team === 0 && !p.keeper)
    .sort((a, b) => distance(a, taker) - distance(b, taker))[0].id;
  match.ball = { x: restart.x, y: restart.y, z: 0, vx: 0, vy: 0, vz: 0,
    owner: taker.id, lastTouch: taker.team, lastPlayer: taker.id, spin: 0, lock: 0, trail: [], carryPath: [] };
}
