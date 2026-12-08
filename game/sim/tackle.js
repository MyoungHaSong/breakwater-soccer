import { announce } from '../ui/commentary.js';
import { distance } from './math.js';

export function pressAndTackle(match, input, dt) {
  const owner = match.players[match.ball.owner];
  if (!owner || owner.keeper || owner.cooldown > 0) return;
  for (const defender of match.players) {
    if (defender.team === owner.team || defender.keeper || defender.cooldown > 0) continue;
    const d = distance(owner, defender);
    const pressing = defender.id === match.active ? input.press : defender.team === 1 || match.press;
    if (d < (pressing ? 29 : 25)) {
      defender.challenge = (defender.challenge ?? 0) + dt;
      if (defender.challenge > (pressing ? .32 : .55)) {
        match.ball.owner = defender.id;
        match.ball.lastTouch = defender.team;
        match.chain = 0; match.charge = 0;
        defender.tackles++; defender.assistedBy = null;
        owner.cooldown = .8; defender.cooldown = .4; defender.challenge = 0;
        if (defender.team === 0) match.active = defender.id;
        announce(match, defender.team === 0 ? 'WON IT BACK! · BREAK FORWARD' : 'TURNOVER · L TO PRESS & SWITCH', 1.7);
        match.events.push('tackle');
        return;
      }
    } else defender.challenge = 0;
  }
}
