import { distance } from '../sim/math.js';
import { beginRestart } from './restarts.js';
import { announce } from '../ui/commentary.js';

export function behindChallenge(victim, defender) {
  const dx = defender.x - victim.x, dy = defender.y - victim.y;
  return dx * victim.faceX + dy * victim.faceY < -Math.hypot(dx, dy) * .55;
}

export function awardFoul(match, victim, defender, reason) {
  defender.booked = true;
  defender.fouls++;
  match.fouls[defender.team]++;
  beginRestart(match, { kind: 'FREE KICK', team: victim.team, x: victim.x, y: victim.y,
    offender: defender.id, reason });
  match.lastRelease = null;
  announce(match, `YELLOW · ${defender.name} #${defender.number} · ${reason}`, 4);
}

export function checkLateChallenge(match, input) {
  const release = match.lastRelease;
  if (!release || match.ball.owner >= 0) return false;
  const age = match.elapsed - release.at;
  if (age < .06 || age > .25) return false;
  const victim = match.players[release.player];
  for (const defender of match.players) {
    const pressing = defender.id === match.active ? input.press : defender.team === 1 || match.press;
    if (defender.team === victim.team || defender.keeper || defender.cooldown > 0 || !pressing) continue;
    if (distance(victim, defender) < 29 && (defender.challenge > .15 || Math.hypot(defender.vx, defender.vy) > 125)) {
      awardFoul(match, victim, defender, 'LATE CHALLENGE');
      return true;
    }
  }
  return false;
}
