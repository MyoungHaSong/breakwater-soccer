import { settlePenalty } from './penalty-result.js';
import { clamp } from './math.js';

export function stepShootout(match, input, dt) {
  if (match.mode !== 'playing') return;
  const s = match.shootout;
  dt = clamp(dt, 0, 1 / 30); s.age += dt; match.elapsed += dt;
  if (s.phase === 'result') {
    if (s.age < 1.7) return;
    if (s.winner !== null) { match.mode = 'ended'; return; }
    s.turn = 1 - s.turn; s.phase = 'aim'; s.age = 0; s.power = 0;
    s.keeper = 0; s.dive = 0; s.committed = false; s.flight = 0; s.shot = null;
    s.aim = 0; s.height = .55;
    return;
  }
  if (s.phase === 'aim') {
    if (s.turn === 0) {
      s.aim = clamp(s.aim + (input.x ?? 0) * dt * .85, -1.08, 1.08);
      s.height = clamp(s.height - (input.y ?? 0) * dt * .55, .08, 1.1);
      if (input.shooting) s.power = Math.min(1, s.power + dt * .72);
      s.keeper = Math.sin(s.age * 2.1) * .25;
    } else {
      if (s.committed) s.keeper += clamp(s.dive - s.keeper, -dt * 2.1, dt * 2.1);
      if (s.age >= 1.6) {
        s.shot = { x: (match.random() - .5) * 1.9, height: .3 + match.random() * .6,
          power: .58 + match.random() * .35, startKeeper: s.keeper };
        s.phase = 'flight'; s.age = 0; s.flight = 0; match.events.push('shot');
      }
    }
    return;
  }
  const duration = .85 - s.shot.power * .28;
  s.flight = Math.min(1, s.age / duration);
  if ((s.turn === 0 && s.age > .16) || (s.turn === 1 && s.committed)) {
    s.keeper += clamp(s.dive - s.keeper, -dt * 2.5, dt * 2.5);
  }
  if (s.flight >= 1) settlePenalty(match);
}
