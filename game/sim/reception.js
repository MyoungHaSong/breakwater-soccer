import { announce } from '../ui/commentary.js';
import { distance } from './math.js';
import { completeCombinationPass, clearCombinationPlay } from './combination-play.js';
import { recordShotOnTarget } from './shot-on-target.js';

export function recoverOrSaveBall(match) {
  const b = match.ball;
  if (b.owner >= 0 || b.lock > 0 || b.z > 31) return;
  for (const p of match.players) {
    if (p.cooldown > 0 || (!p.keeper && b.z > 10)) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (distance(p, b) > (p.keeper && p.dive ? 22 : p.keeper ? 18 : 17)) continue;
    if (p.keeper && b.lastTouch !== p.team) recordShotOnTarget(match, b.lastTouch);
    if (p.keeper && speed > 190 && b.lastTouch !== p.team) {
      match.saves[p.team]++;
      p.saves++;
      match.events.push('save');
      announce(match, `${match.clubs[p.team].name} KEEPER · WHAT A SAVE!`, 2);
    }
    if (b.passTeam === p.team && b.lastPlayer !== p.id) {
      match.passes[p.team]++;
      match.players[b.lastPlayer].completed++;
      completeCombinationPass(match, match.players[b.lastPlayer], p);
      p.assistedBy = b.lastPlayer;
      if (p.team === 0) {
        match.chain++;
        if (b.passOrigin) {
          match.links.push({ from: b.passOrigin, to: { x: p.x, y: p.y }, approach: b.passApproach, life: 12, number: match.chain });
          if (match.links.length > 3) match.links.shift();
        }
        p.stamina = Math.min(1, p.stamina + .12);
        announce(match, match.chain > 1 ? `${match.chain} PASS MOVE · THE DEFENCE IS OPENING` : 'CLEAN PASS · NOW FIND THE NEXT RUN', 2);
      }
    } else if (b.lastTouch !== p.team) {
      match.chain = 0; match.links = []; p.assistedBy = null;
      clearCombinationPlay(match);
    }
    b.owner = p.id; b.lastTouch = p.team; b.passTeam = null;
    b.carryPath = [{ x: p.x, y: p.y }];
    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
    p.think = .65;
    p.cooldown = .3;
    if (p.team === 0 && !p.keeper) match.active = p.id;
    break;
  }
}
